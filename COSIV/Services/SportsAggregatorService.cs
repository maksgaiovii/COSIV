using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class SportsAggregatorService(
    TheOddsApiProvider provider,
    IMongoRepository<User> userRepo,
    ILogger<SportsAggregatorService> logger) : ISportsAggregatorService
{
    public Task<List<string>> GetAllSportsAsync(CancellationToken ct = default) =>
        provider.GetAllSportsAsync(ct);

    public Task<List<string>> GetLeaguesBySportAsync(string sport, CancellationToken ct = default) =>
        provider.GetLeaguesBySportAsync(sport, ct);

    public Task<List<string>> GetTeamsByLeagueAsync(string league, CancellationToken ct = default) =>
        provider.GetTeamsByLeagueAsync(league, ct);

    public async Task<List<SportsEventDto>> GetPersonalizedUpcomingEventsAsync(
        string userId, CancellationToken ct = default)
    {
        var user = await userRepo.GetByIdAsync(userId, ct);
        if (user is null)
        {
            logger.LogWarning("[Sports] User {UserId} not found.", userId);
            return [];
        }

        // FavoriteLeagues are sport titles (e.g. "English Premier League").
        // FavoriteSports are group names (e.g. "Soccer") — we expand them to all sport titles in that group.
        // Union both sets to determine which sport titles to fetch.
        var allSportMetas = await provider.GetCachedSportsAsync(ct);

        var sportTitlesFromGroups = allSportMetas
            .Where(s => user.FavoriteSports.Any(g => string.Equals(g, s.Group, StringComparison.OrdinalIgnoreCase)))
            .Select(s => s.Title)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var sportTitlesToFetch = sportTitlesFromGroups
            .Union(user.FavoriteLeagues, StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (sportTitlesToFetch.Count == 0)
        {
            // Nothing configured — fetch all active sports (up to a cap to preserve API budget)
            sportTitlesToFetch = allSportMetas.Select(s => s.Title).Take(10).ToList();
        }

        logger.LogInformation(
            "[Sports] user={UserId} fetching {Count} sport titles: [{Titles}]",
            userId, sportTitlesToFetch.Count, string.Join(", ", sportTitlesToFetch));

        var from = DateTime.UtcNow.Date;
        var to   = from.AddDays(14);

        var fetchTasks = sportTitlesToFetch.Select(title =>
            provider.FetchUpcomingEventsAsync(title, from, to, ct));

        var results   = await Task.WhenAll(fetchTasks);
        var allEvents = results.SelectMany(e => e).ToList();

        logger.LogInformation("[Sports] Raw events fetched: {Count}", allEvents.Count);

        // Filter strictly by FavoriteTeams if any are configured.
        // If no teams are set, return all events for the configured sports/leagues.
        var favTeams = user.FavoriteTeams.Select(t => t.ToLowerInvariant()).ToHashSet();

        List<SportsEventDto> filtered;
        if (favTeams.Count > 0)
        {
            filtered = allEvents.Where(e =>
                favTeams.Contains(e.HomeTeam.ToLowerInvariant()) ||
                favTeams.Contains(e.AwayTeam.ToLowerInvariant()))
                .ToList();

            logger.LogInformation("[Sports] After team filter: {Count} events.", filtered.Count);
        }
        else
        {
            logger.LogInformation("[Sports] No team prefs; returning all {Count} events.", allEvents.Count);
            filtered = allEvents;
        }

        return filtered
            .OrderBy(e => e.Status switch { "Live" => 0, "Upcoming" => 1, _ => 2 })
            .ThenBy(e => e.MatchDate)
            .ToList();
    }
}
