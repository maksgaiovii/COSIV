using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class SportsAggregatorService(
    ISportsDataProvider provider,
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

        return await GetFilteredEventsAsync(user, ct);
    }

    // Internal for unit-test access
    internal async Task<List<SportsEventDto>> GetFilteredEventsAsync(User user, CancellationToken ct)
    {
        var favTeams   = user.FavoriteTeams  .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var favLeagues = user.FavoriteLeagues.ToHashSet(StringComparer.OrdinalIgnoreCase);
        var favSports  = user.FavoriteSports .ToHashSet(StringComparer.OrdinalIgnoreCase);

        if (favLeagues.Count == 0 && favSports.Count == 0)
        {
            logger.LogInformation("[Sports] No sports/leagues configured for user — returning empty.");
            return [];
        }

        var from = DateTime.UtcNow.Date;
        var to   = from.AddDays(14);

        // Fetch in parallel: one task per FavoriteLeague + one per FavoriteSport group
        var leagueTasks = favLeagues.Select(l => provider.FetchEventsByLeagueTitleAsync(l, from, to, ct));
        var sportTasks  = favSports .Select(g => provider.FetchEventsBySportGroupAsync(g, from, to, ct));

        var allResults = await Task.WhenAll(leagueTasks.Concat(sportTasks));
        var allEvents  = allResults.SelectMany(e => e).DistinctBy(e => e.Id).ToList();

        logger.LogInformation("[Sports] Raw events: {Count}", allEvents.Count);

        if (allEvents.Count == 0) return [];

        // Pre-compute per-league and per-sport sets to drive the "unless" conditions
        var teamsPerLeague = allEvents
            .GroupBy(e => e.League, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(
                g => g.Key,
                g => g.SelectMany(e => new[] { e.HomeTeam, e.AwayTeam })
                       .ToHashSet(StringComparer.OrdinalIgnoreCase),
                StringComparer.OrdinalIgnoreCase);

        var leaguesPerSport = allEvents
            .GroupBy(e => e.Sport, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(
                g => g.Key,
                g => g.Select(e => e.League).ToHashSet(StringComparer.OrdinalIgnoreCase),
                StringComparer.OrdinalIgnoreCase);

        var teamsPerSport = allEvents
            .GroupBy(e => e.Sport, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(
                g => g.Key,
                g => g.SelectMany(e => new[] { e.HomeTeam, e.AwayTeam })
                       .ToHashSet(StringComparer.OrdinalIgnoreCase),
                StringComparer.OrdinalIgnoreCase);

        var seen   = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var result = new List<SportsEventDto>();

        void Add(SportsEventDto e) { if (seen.Add(e.Id)) result.Add(e); }

        // ── Rule 1: FavoriteTeam — highest specificity, always include ────────
        foreach (var e in allEvents)
            if (favTeams.Contains(e.HomeTeam) || favTeams.Contains(e.AwayTeam))
                Add(e);

        // ── Rule 2: FavoriteLeague — include all UNLESS a FavoriteTeam ────────
        //    plays in this league (team matches already added by Rule 1)
        foreach (var league in favLeagues)
        {
            var teamsHere = teamsPerLeague.GetValueOrDefault(league, []);
            if (!favTeams.Overlaps(teamsHere))
                foreach (var e in allEvents.Where(e =>
                    string.Equals(e.League, league, StringComparison.OrdinalIgnoreCase)))
                    Add(e);
        }

        // ── Rule 3: FavoriteSport — include all UNLESS a FavoriteLeague ───────
        //    or FavoriteTeam is present within this sport
        foreach (var sport in favSports)
        {
            var leaguesHere = leaguesPerSport.GetValueOrDefault(sport, []);
            var teamsHere   = teamsPerSport  .GetValueOrDefault(sport, []);

            if (!favLeagues.Overlaps(leaguesHere) && !favTeams.Overlaps(teamsHere))
                foreach (var e in allEvents.Where(e =>
                    string.Equals(e.Sport, sport, StringComparison.OrdinalIgnoreCase)))
                    Add(e);
        }

        logger.LogInformation("[Sports] After hierarchical filter: {Count} events.", result.Count);

        return result
            .OrderBy(e => e.Status switch { "Live" => 0, "Upcoming" => 1, _ => 2 })
            .ThenBy(e => e.MatchDate)
            .ToList();
    }
}
