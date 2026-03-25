using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class SportsAggregatorService(
    IEnumerable<ISportsDataProvider> providers,
    IMongoRepository<User> userRepo,
    ILogger<SportsAggregatorService> logger) : ISportsAggregatorService
{
    // Use the first registered provider for metadata calls
    private ISportsDataProvider Primary => providers.First();

    public Task<List<string>> GetAllSportsAsync(CancellationToken ct = default) =>
        Primary.GetAllSportsAsync(ct);

    public Task<List<string>> GetLeaguesBySportAsync(string sport, CancellationToken ct = default) =>
        Primary.GetLeaguesBySportAsync(sport, ct);

    public Task<List<string>> GetTeamsByLeagueAsync(string league, CancellationToken ct = default) =>
        Primary.GetTeamsByLeagueAsync(league, ct);

    public async Task<List<SportsEventDto>> GetPersonalizedUpcomingEventsAsync(
        string userId, CancellationToken ct = default)
    {
        var user = await userRepo.GetByIdAsync(userId, ct);
        if (user is null)
        {
            logger.LogWarning("[Sports] User {UserId} not found.", userId);
            return [];
        }

        var favSports  = user.FavoriteSports.Count > 0 ? user.FavoriteSports : ["Soccer"];
        var favTeams   = user.FavoriteTeams  .Select(t => t.ToLowerInvariant()).ToHashSet();
        var favLeagues = user.FavoriteLeagues.Select(l => l.ToLowerInvariant()).ToHashSet();

        var from = DateTime.UtcNow.Date;
        var to   = from.AddDays(7);

        logger.LogInformation(
            "[Sports] user={UserId} sports=[{Sports}] teams=[{Teams}] leagues=[{Leagues}]",
            userId,
            string.Join(',', favSports),
            string.Join(',', user.FavoriteTeams),
            string.Join(',', user.FavoriteLeagues));

        // Strict opt-in: only fetch sports the user cares about
        var fetchTasks = favSports
            .SelectMany(sport => providers.Select(p => p.FetchUpcomingEventsAsync(sport, from, to, ct)));

        var results   = await Task.WhenAll(fetchTasks);
        var allEvents = results.SelectMany(e => e).ToList();

        logger.LogInformation("[Sports] Raw events fetched: {Count}", allEvents.Count);

        // Strict filtering: user must have at least one matching team OR league.
        // If they have a favourite sport but no teams/leagues configured, return nothing
        // for that sport — requiring explicit opt-in rather than dumping all events.
        bool hasFilter = favTeams.Count > 0 || favLeagues.Count > 0;

        List<SportsEventDto> filtered;
        if (hasFilter)
        {
            filtered = allEvents.Where(e =>
                favLeagues.Contains(e.League.ToLowerInvariant()) ||
                favTeams.Contains(e.HomeTeam.ToLowerInvariant()) ||
                favTeams.Contains(e.AwayTeam.ToLowerInvariant()))
                .ToList();

            logger.LogInformation("[Sports] After preference filter: {Count} events.", filtered.Count);
        }
        else
        {
            // No teams/leagues configured at all — return everything so the UI isn't blank
            logger.LogInformation("[Sports] No team/league prefs set; returning all {Count} events.", allEvents.Count);
            filtered = allEvents;
        }

        return filtered
            .OrderBy(e => e.Status switch { "Live" => 0, "Upcoming" => 1, _ => 2 })
            .ThenBy(e => e.MatchDate)
            .ToList();
    }
}
