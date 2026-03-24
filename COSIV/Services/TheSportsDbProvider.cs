using System.Text.Json;
using System.Text.Json.Serialization;
using COSIV.DTOs;

namespace COSIV.Services;

/// <summary>
/// Calls the TheSportsDB free-tier API (API key "3").
/// Endpoint: GET https://www.thesportsdb.com/api/v1/json/3/eventsday.php?d={date}&s={sport}
/// No account or API key required for the free tier.
/// </summary>
public class TheSportsDbProvider(HttpClient httpClient, ILogger<TheSportsDbProvider> logger) : ISportsDataProvider
{
    private const string BaseUrl = "https://www.thesportsdb.com/api/v1/json/3";

    private static readonly JsonSerializerOptions JsonOpts = new() { PropertyNameCaseInsensitive = true };

    public async Task<List<SportsEventDto>> FetchUpcomingEventsAsync(
        string sport, DateTime from, DateTime to, CancellationToken ct = default)
    {
        var results = new List<SportsEventDto>();
        var current = from.Date;

        while (current <= to.Date)
        {
            try
            {
                var url  = $"{BaseUrl}/eventsday.php?d={current:yyyy-MM-dd}&s={Uri.EscapeDataString(sport)}";
                var json = await httpClient.GetStringAsync(url, ct);
                var root = JsonSerializer.Deserialize<TheSportsDbDayResponse>(json, JsonOpts);

                if (root?.Events is { Count: > 0 })
                    results.AddRange(root.Events.Select(e => MapEvent(e, sport)));
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "[TheSportsDb] Failed fetching {Sport} on {Date}.", sport, current.ToString("yyyy-MM-dd"));
            }

            current = current.AddDays(1);
        }

        return results;
    }

    private static SportsEventDto MapEvent(TheSportsDbEvent e, string sport) => new(
        Id:        e.IdEvent ?? Guid.NewGuid().ToString(),
        Sport:     e.StrSport  ?? sport,
        League:    e.StrLeague ?? string.Empty,
        HomeTeam:  e.StrHomeTeam ?? string.Empty,
        AwayTeam:  e.StrAwayTeam ?? string.Empty,
        MatchDate: ParseMatchDate(e.DateEvent, e.StrTime),
        Status:    MapStatus(e.StrStatus)
    );

    private static DateTime ParseMatchDate(string? date, string? time)
    {
        if (!DateTime.TryParse(date, out var d)) return DateTime.UtcNow;
        if (TimeSpan.TryParse(time?.Split('+')[0].Split('-')[0], out var t))
            return d.Add(t);
        return d;
    }

    private static string MapStatus(string? raw) => raw?.ToLowerInvariant() switch
    {
        "match finished" or "ft" or "aet" or "pen" => "Finished",
        "1h" or "ht" or "2h" or "et" or "live"     => "Live",
        _                                           => "Upcoming"
    };

    // ── TheSportsDB response shape ────────────────────────────────────────────
    private sealed class TheSportsDbDayResponse
    {
        [JsonPropertyName("events")]
        public List<TheSportsDbEvent>? Events { get; set; }
    }

    private sealed class TheSportsDbEvent
    {
        [JsonPropertyName("idEvent")]      public string? IdEvent     { get; set; }
        [JsonPropertyName("strEvent")]     public string? StrEvent    { get; set; }
        [JsonPropertyName("strHomeTeam")]  public string? StrHomeTeam { get; set; }
        [JsonPropertyName("strAwayTeam")]  public string? StrAwayTeam { get; set; }
        [JsonPropertyName("strLeague")]    public string? StrLeague   { get; set; }
        [JsonPropertyName("strSport")]     public string? StrSport    { get; set; }
        [JsonPropertyName("dateEvent")]    public string? DateEvent   { get; set; }
        [JsonPropertyName("strTime")]      public string? StrTime     { get; set; }
        [JsonPropertyName("strStatus")]    public string? StrStatus   { get; set; }
    }
}
