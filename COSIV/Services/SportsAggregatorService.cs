using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class SportsAggregatorService(
    ISportsDataProvider provider,
    IMongoRepository<User> userRepo,
    ILogger<SportsAggregatorService> logger) : ISportsAggregatorService
{
    // Well-known keys that cover the most popular sports globally.
    // These are used both for team-only resolution and for the popular fallback.
    private static readonly IReadOnlyList<string> PopularSportKeys =
    [
        "soccer_epl",
        "soccer_uefa_champs_league",
        "soccer_germany_bundesliga",
        "soccer_spain_la_liga",
        "soccer_italy_serie_a",
        "basketball_nba",
        "americanfootball_nfl",
        "baseball_mlb",
        "tennis_atp"
    ];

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

        var from = DateTime.UtcNow.Date;
        var to   = from.AddDays(14);

        // ── Step 1: Resolve fetch tasks ───────────────────────────────────────
        // FavoriteLeagues → fetch by title
        var leagueTasks = favLeagues.Select(l => provider.FetchEventsByLeagueTitleAsync(l, from, to, ct));

        // FavoriteSports → fetch entire group
        var sportTasks  = favSports.Select(g => provider.FetchEventsBySportGroupAsync(g, from, to, ct));

        // FavoriteTeams only (no leagues or sports configured):
        // Scan popular keys to locate the team's sport. The popular cache covers
        // the most common cases (NBA, EPL, NFL, etc.) with no extra budget cost
        // after the first call due to IMemoryCache (12 h TTL).
        var teamOnlyMode = favTeams.Count > 0 && favLeagues.Count == 0 && favSports.Count == 0;
        var teamSearchTasks = teamOnlyMode
            ? PopularSportKeys.Select(k => provider.FetchEventsBySportKeyAsync(k, from, to, ct))
            : [];

        logger.LogInformation(
            "[Sports] user prefs — sports:{S} leagues:{L} teams:{T} teamOnlyMode:{M}",
            favSports.Count, favLeagues.Count, favTeams.Count, teamOnlyMode);

        var allResults = await Task.WhenAll(leagueTasks.Concat(sportTasks).Concat(teamSearchTasks));
        var allEvents  = allResults.SelectMany(e => e).DistinctBy(e => e.Id).ToList();

        logger.LogInformation("[Sports] Raw events fetched: {Count}", allEvents.Count);

        // ── Step 2: Apply hierarchical preference filter ──────────────────────
        var personalized = allEvents.Count > 0
            ? ApplyHierarchicalFilter(allEvents, favTeams, favLeagues, favSports)
            : [];

        logger.LogInformation("[Sports] Personalized result: {Count}", personalized.Count);

        // ── Step 3: Popular events fallback (< 2 matches) ────────────────────
        if (personalized.Count < 2)
        {
            var today    = DateTime.UtcNow.Date;
            var tomorrow = today.AddHours(24);

            // Popular keys are almost certainly already cached from Step 1 or
            // a prior request — IMemoryCache prevents redundant HTTP calls.
            var popularFetchTasks = PopularSportKeys
                .Select(k => provider.FetchEventsBySportKeyAsync(k, today, tomorrow, ct));
            var popularRaw = await Task.WhenAll(popularFetchTasks);

            var seenIds  = personalized.Select(e => e.Id).ToHashSet(StringComparer.OrdinalIgnoreCase);
            var fallback = popularRaw
                .SelectMany(e => e)
                .Where(e => !seenIds.Contains(e.Id))
                .Select(e => e with { IsPopularFallback = true })
                .DistinctBy(e => e.Id)
                .ToList();

            logger.LogInformation("[Sports] Popular fallback appended: {Count}", fallback.Count);
            personalized.AddRange(fallback);
        }

        return personalized
            .OrderBy(e => e.IsPopularFallback)                                 // personalized first
            .ThenBy(e => e.Status switch { "Live" => 0, "Upcoming" => 1, _ => 2 })
            .ThenBy(e => e.MatchDate)
            .ToList();
    }

    // ── Hierarchical filter ───────────────────────────────────────────────────

    private static List<SportsEventDto> ApplyHierarchicalFilter(
        List<SportsEventDto> allEvents,
        HashSet<string> favTeams,
        HashSet<string> favLeagues,
        HashSet<string> favSports)
    {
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

        // Rule 1 — FavoriteTeam: always include (highest specificity)
        foreach (var e in allEvents)
            if (favTeams.Contains(e.HomeTeam) || favTeams.Contains(e.AwayTeam))
                Add(e);

        // Rule 2 — FavoriteLeague: include all UNLESS a FavoriteTeam plays there
        foreach (var league in favLeagues)
        {
            var teamsHere = teamsPerLeague.GetValueOrDefault(league, []);
            if (!favTeams.Overlaps(teamsHere))
                foreach (var e in allEvents.Where(e =>
                    string.Equals(e.League, league, StringComparison.OrdinalIgnoreCase)))
                    Add(e);
        }

        // Rule 3 — FavoriteSport: include all UNLESS a FavoriteLeague or
        // FavoriteTeam is configured within this sport
        foreach (var sport in favSports)
        {
            var leaguesHere = leaguesPerSport.GetValueOrDefault(sport, []);
            var teamsHere   = teamsPerSport  .GetValueOrDefault(sport, []);
            if (!favLeagues.Overlaps(leaguesHere) && !favTeams.Overlaps(teamsHere))
                foreach (var e in allEvents.Where(e =>
                    string.Equals(e.Sport, sport, StringComparison.OrdinalIgnoreCase)))
                    Add(e);
        }

        return result;
    }
}
