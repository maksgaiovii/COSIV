using System.Text.Json;
using System.Text.Json.Serialization;
using COSIV.DTOs;

namespace COSIV.Services;

/// <summary>
/// Calls the TheSportsDB free-tier API (API key "123").
/// Endpoint: GET https://www.thesportsdb.com/api/v1/json/123/eventsday.php?d={date}&s={sport}
/// Free tier: ~30 req/min. We cap the window to 3 days to stay conservative.
/// </summary>
public class TheSportsDbProvider(HttpClient httpClient, ILogger<TheSportsDbProvider> logger) : ISportsDataProvider
{
    private const string BaseUrl   = "https://www.thesportsdb.com/api/v1/json/123";
    private const int    MaxDays   = 3; // keep request count low on free tier

    private static readonly JsonSerializerOptions JsonOpts = new() { PropertyNameCaseInsensitive = true };

    public async Task<List<SportsEventDto>> FetchUpcomingEventsAsync(
        string sport, DateTime from, DateTime to, CancellationToken ct = default)
    {
        var results = new List<SportsEventDto>();
        var cap     = from.Date.AddDays(MaxDays - 1);
        var current = from.Date;
        var end     = to.Date < cap ? to.Date : cap;

        while (current <= end)
        {
            try
            {
                var url  = $"{BaseUrl}/eventsday.php?d={current:yyyy-MM-dd}&s={Uri.EscapeDataString(sport)}";
                logger.LogDebug("[TheSportsDb] GET {Url}", url);
                var json = await httpClient.GetStringAsync(url, ct);
                var root = JsonSerializer.Deserialize<TheSportsDbDayResponse>(json, JsonOpts);

                if (root?.Events is { Count: > 0 })
                    results.AddRange(root.Events.Select(e => MapEvent(e, sport)));
                else
                    logger.LogDebug("[TheSportsDb] No events for {Sport} on {Date}", sport, current.ToString("yyyy-MM-dd"));
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "[TheSportsDb] Failed fetching {Sport} on {Date}.", sport, current.ToString("yyyy-MM-dd"));
            }

            current = current.AddDays(1);
        }

        logger.LogInformation("[TheSportsDb] Fetched {Count} events for sport={Sport}", results.Count, sport);
        return results;
    }

    private static SportsEventDto MapEvent(TheSportsDbEvent e, string sport) => new(
        Id:        e.IdEvent ?? Guid.NewGuid().ToString(),
        Sport:     e.StrSport   ?? sport,
        League:    e.StrLeague  ?? string.Empty,
        HomeTeam:  e.StrHomeTeam ?? string.Empty,
        AwayTeam:  e.StrAwayTeam ?? string.Empty,
        MatchDate: ParseTimestamp(e.StrTimestamp) ?? ParseDateAndTime(e.DateEvent, e.StrTime),
        Status:    MapStatus(e.StrStatus)
    );

    /// <summary>Prefer strTimestamp (ISO 8601) when present.</summary>
    private static DateTime? ParseTimestamp(string? ts)
    {
        if (string.IsNullOrWhiteSpace(ts)) return null;
        return DateTime.TryParse(ts, null, System.Globalization.DateTimeStyles.RoundtripKind, out var dt)
            ? dt.ToUniversalTime()
            : null;
    }

    /// <summary>Fallback: combine dateEvent + strTime manually.</summary>
    private static DateTime ParseDateAndTime(string? date, string? time)
    {
        if (!DateTime.TryParse(date, out var d)) return DateTime.UtcNow;
        // strTime format: "15:00:00+00:00" — strip timezone suffix before parsing
        var timePart = time?.Split('+')[0].TrimEnd();
        if (!string.IsNullOrEmpty(timePart) && TimeSpan.TryParse(timePart, out var t))
            return d.Add(t);
        return d;
    }

    // ── Metadata endpoints ────────────────────────────────────────────────────

    public async Task<List<string>> GetAllSportsAsync(CancellationToken ct = default)
    {
        try
        {
            var json = await httpClient.GetStringAsync($"{BaseUrl}/all_sports.php", ct);
            var root = JsonSerializer.Deserialize<AllSportsResponse>(json, JsonOpts);
            return root?.Sports?.Select(s => s.StrSport).Where(s => !string.IsNullOrEmpty(s)).Select(s => s!).ToList() ?? [];
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "[TheSportsDb] GetAllSportsAsync failed.");
            return [];
        }
    }

    public async Task<List<string>> GetLeaguesBySportAsync(string sport, CancellationToken ct = default)
    {
        try
        {
            // Free tier requires fetching all leagues and filtering in-memory
            var json = await httpClient.GetStringAsync($"{BaseUrl}/all_leagues.php", ct);
            var root = JsonSerializer.Deserialize<AllLeaguesResponse>(json, JsonOpts);
            return root?.Leagues?
                .Where(l => string.Equals(l.StrSport, sport, StringComparison.OrdinalIgnoreCase)
                         && !string.IsNullOrEmpty(l.StrLeague))
                .Select(l => l.StrLeague!)
                .ToList() ?? [];
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "[TheSportsDb] GetLeaguesBySportAsync failed for sport={Sport}.", sport);
            return [];
        }
    }

    public async Task<List<string>> GetTeamsByLeagueAsync(string league, CancellationToken ct = default)
    {
        try
        {
            var url  = $"{BaseUrl}/search_all_teams.php?l={Uri.EscapeDataString(league)}";
            var json = await httpClient.GetStringAsync(url, ct);
            var root = JsonSerializer.Deserialize<SearchTeamsResponse>(json, JsonOpts);
            return root?.Teams?.Select(t => t.StrTeam).Where(t => !string.IsNullOrEmpty(t)).Select(t => t!).ToList() ?? [];
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "[TheSportsDb] GetTeamsByLeagueAsync failed for league={League}.", league);
            return [];
        }
    }

    private static string MapStatus(string? raw) => raw?.ToLowerInvariant() switch
    {
        "match finished" or "ft" or "aet" or "pen" or "finished" => "Finished",
        "1h" or "ht" or "2h" or "et" or "live"                   => "Live",
        _                                                         => "Upcoming"
    };

    // ── TheSportsDB response shape ────────────────────────────────────────────
    private sealed class TheSportsDbDayResponse
    {
        [JsonPropertyName("events")]
        public List<TheSportsDbEvent>? Events { get; set; }
    }

    private sealed class AllSportsResponse
    {
        [JsonPropertyName("sports")]
        public List<SportEntry>? Sports { get; set; }
    }
    private sealed class SportEntry
    {
        [JsonPropertyName("strSport")] public string? StrSport { get; set; }
    }

    private sealed class AllLeaguesResponse
    {
        [JsonPropertyName("leagues")]
        public List<LeagueEntry>? Leagues { get; set; }
    }
    private sealed class LeagueEntry
    {
        [JsonPropertyName("strLeague")] public string? StrLeague { get; set; }
        [JsonPropertyName("strSport")]  public string? StrSport  { get; set; }
    }

    private sealed class SearchTeamsResponse
    {
        [JsonPropertyName("teams")]
        public List<TeamEntry>? Teams { get; set; }
    }
    private sealed class TeamEntry
    {
        [JsonPropertyName("strTeam")] public string? StrTeam { get; set; }
    }

    private sealed class TheSportsDbEvent
    {
        [JsonPropertyName("idEvent")]        public string? IdEvent      { get; set; }
        [JsonPropertyName("strTimestamp")]   public string? StrTimestamp { get; set; }
        [JsonPropertyName("strHomeTeam")]    public string? StrHomeTeam  { get; set; }
        [JsonPropertyName("strAwayTeam")]    public string? StrAwayTeam  { get; set; }
        [JsonPropertyName("strLeague")]      public string? StrLeague    { get; set; }
        [JsonPropertyName("strSport")]       public string? StrSport     { get; set; }
        [JsonPropertyName("dateEvent")]      public string? DateEvent    { get; set; }
        [JsonPropertyName("strTime")]        public string? StrTime      { get; set; }
        [JsonPropertyName("strStatus")]      public string? StrStatus    { get; set; }
        [JsonPropertyName("strPostponed")]   public string? StrPostponed { get; set; }
    }
}
