using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class SportsAggregatorService(
    IEnumerable<ISportsDataProvider> providers,
    IMongoRepository<User> userRepo,
    ILogger<SportsAggregatorService> logger) : ISportsAggregatorService
{
    public async Task<List<SportsEventDto>> GetPersonalizedUpcomingEventsAsync(
        string userId, CancellationToken ct = default)
    {
        // 1. Load user preferences
        var user = await userRepo.GetByIdAsync(userId, ct);
        if (user is null)
        {
            logger.LogWarning("[Sports] User {UserId} not found; returning empty list.", userId);
            return [];
        }

        var favSports  = user.FavoriteSports.Count  > 0 ? user.FavoriteSports  : ["Soccer"];
        var favTeams   = user.FavoriteTeams  .Select(t => t.ToLowerInvariant()).ToHashSet();
        var favLeagues = user.FavoriteLeagues.Select(l => l.ToLowerInvariant()).ToHashSet();

        var from = DateTime.UtcNow.Date;
        var to   = from.AddDays(7);

        logger.LogInformation(
            "[Sports] Fetching events for user={UserId} sports=[{Sports}] from={From:yyyy-MM-dd} to={To:yyyy-MM-dd}",
            userId, string.Join(',', favSports), from, to);

        // 2. Fetch from all providers in parallel, grouped by sport
        var fetchTasks = favSports
            .SelectMany(sport => providers.Select(p => p.FetchUpcomingEventsAsync(sport, from, to, ct)));

        var results = await Task.WhenAll(fetchTasks);
        var allEvents = results.SelectMany(e => e).ToList();

        logger.LogInformation("[Sports] Total raw events fetched: {Count}", allEvents.Count);

        // 3. Filter: keep events where home or away team OR league matches preferences.
        //    If nothing matches (preferences too specific / no data for those teams today),
        //    fall back to returning all fetched events so the UI is never empty.
        bool hasPrefs = favTeams.Count > 0 || favLeagues.Count > 0;

        List<SportsEventDto> filtered;
        if (hasPrefs)
        {
            filtered = allEvents.Where(e =>
                favTeams.Contains(e.HomeTeam.ToLowerInvariant()) ||
                favTeams.Contains(e.AwayTeam.ToLowerInvariant()) ||
                favLeagues.Contains(e.League.ToLowerInvariant()))
                .ToList();

            if (filtered.Count == 0)
            {
                logger.LogInformation(
                    "[Sports] No events matched preferences — returning all {Count} fetched events as fallback.",
                    allEvents.Count);
                filtered = allEvents;
            }
        }
        else
        {
            filtered = allEvents;
        }

        // 4. Sort: Live first, then Upcoming by date, Finished last
        return filtered
            .OrderBy(e => e.Status switch { "Live" => 0, "Upcoming" => 1, _ => 2 })
            .ThenBy(e => e.MatchDate)
            .ToList();
    }
}
