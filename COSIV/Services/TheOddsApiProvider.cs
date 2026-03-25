using System.Text.Json;
using System.Text.Json.Serialization;
using COSIV.DTOs;
using Microsoft.Extensions.Caching.Memory;

namespace COSIV.Services;

public class TheOddsApiProvider(
    HttpClient http,
    IConfiguration configuration,
    IMemoryCache cache,
    ILogger<TheOddsApiProvider> logger) : ISportsDataProvider
{
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private const string BaseUrl       = "https://api.the-odds-api.com";
    private const string CacheSports   = "odds:sports";
    private const string CacheEventsPrefix = "odds:events:";

    private string ApiKey => configuration["SportsApis:TheOddsApiKey"]
        ?? throw new InvalidOperationException("SportsApis:TheOddsApiKey is not configured.");

    // ── Internal response models ──────────────────────────────────────────────

    internal record OddsApiSport(
        [property: JsonPropertyName("key")]    string Key,
        [property: JsonPropertyName("group")]  string Group,
        [property: JsonPropertyName("title")]  string Title,
        [property: JsonPropertyName("active")] bool   Active);

    private record OddsApiEvent(
        [property: JsonPropertyName("id")]           string   Id,
        [property: JsonPropertyName("sport_key")]    string   SportKey,
        [property: JsonPropertyName("sport_title")]  string   SportTitle,
        [property: JsonPropertyName("commence_time")]DateTime CommenceTime,
        [property: JsonPropertyName("home_team")]    string   HomeTeam,
        [property: JsonPropertyName("away_team")]    string   AwayTeam);

    // ── ISportsDataProvider ───────────────────────────────────────────────────

    public async Task<List<string>> GetAllSportsAsync(CancellationToken ct = default)
    {
        var sports = await GetCachedSportsAsync(ct);
        return sports.Select(s => s.Group).Distinct(StringComparer.OrdinalIgnoreCase).OrderBy(g => g).ToList();
    }

    public async Task<List<string>> GetLeaguesBySportAsync(string sport, CancellationToken ct = default)
    {
        var sports = await GetCachedSportsAsync(ct);
        return sports
            .Where(s => string.Equals(s.Group, sport, StringComparison.OrdinalIgnoreCase))
            .Select(s => s.Title)
            .OrderBy(t => t)
            .ToList();
    }

    public async Task<List<string>> GetTeamsByLeagueAsync(string league, CancellationToken ct = default)
    {
        var sports = await GetCachedSportsAsync(ct);
        var sport  = sports.FirstOrDefault(s => string.Equals(s.Title, league, StringComparison.OrdinalIgnoreCase));
        if (sport is null) return [];

        var events = await GetCachedEventsAsync(sport.Key, ct);
        return events
            .SelectMany(e => new[] { e.HomeTeam, e.AwayTeam })
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(t => t)
            .ToList();
    }

    public async Task<List<SportsEventDto>> FetchUpcomingEventsAsync(
        string sport, DateTime from, DateTime to, CancellationToken ct = default)
    {
        // `sport` here is a sport title (e.g. "English Premier League")
        var sports    = await GetCachedSportsAsync(ct);
        var sportMeta = sports.FirstOrDefault(s => string.Equals(s.Title, sport, StringComparison.OrdinalIgnoreCase));
        if (sportMeta is null)
        {
            logger.LogWarning("[OddsApi] No sport key found for title '{Sport}'.", sport);
            return [];
        }

        var events = await GetCachedEventsAsync(sportMeta.Key, ct);
        return events
            .Where(e => e.CommenceTime >= from && e.CommenceTime <= to)
            .Select(e => MapToDto(e, sportMeta.Group))
            .ToList();
    }

    // ── Internal cache helpers ────────────────────────────────────────────────

    internal async Task<List<OddsApiSport>> GetCachedSportsAsync(CancellationToken ct)
    {
        if (cache.TryGetValue(CacheSports, out List<OddsApiSport>? cached))
            return cached!;

        logger.LogInformation("[OddsApi] Fetching sports list from API.");
        var url      = $"{BaseUrl}/v4/sports/?apiKey={ApiKey}";
        var response = await http.GetAsync(url, ct);
        response.EnsureSuccessStatusCode();

        var body   = await response.Content.ReadAsStringAsync(ct);
        var sports = JsonSerializer.Deserialize<List<OddsApiSport>>(body, JsonOpts) ?? [];
        var active = sports.Where(s => s.Active).ToList();

        cache.Set(CacheSports, active, TimeSpan.FromHours(24));
        logger.LogInformation("[OddsApi] Cached {Count} active sports for 24 h.", active.Count);
        return active;
    }

    private async Task<List<OddsApiEvent>> GetCachedEventsAsync(string sportKey, CancellationToken ct)
    {
        var cacheKey = $"{CacheEventsPrefix}{sportKey}";
        if (cache.TryGetValue(cacheKey, out List<OddsApiEvent>? cached))
            return cached!;

        logger.LogInformation("[OddsApi] Fetching events for sport key '{Key}'.", sportKey);
        var url      = $"{BaseUrl}/v4/sports/{sportKey}/events?apiKey={ApiKey}";
        var response = await http.GetAsync(url, ct);

        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("[OddsApi] Non-200 for {Key}: {Status}", sportKey, response.StatusCode);
            return [];
        }

        var body   = await response.Content.ReadAsStringAsync(ct);
        var events = JsonSerializer.Deserialize<List<OddsApiEvent>>(body, JsonOpts) ?? [];

        cache.Set(cacheKey, events, TimeSpan.FromHours(12));
        logger.LogInformation("[OddsApi] Cached {Count} events for '{Key}' for 12 h.", events.Count, sportKey);
        return events;
    }

    // ── Mapping ───────────────────────────────────────────────────────────────

    private static SportsEventDto MapToDto(OddsApiEvent e, string group)
    {
        var now    = DateTime.UtcNow;
        var status = e.CommenceTime <= now && e.CommenceTime > now.AddHours(-3) ? "Live"
                   : e.CommenceTime < now                                        ? "Finished"
                   : "Upcoming";

        return new SportsEventDto(e.Id, group, e.SportTitle, e.HomeTeam, e.AwayTeam, e.CommenceTime, status);
    }
}
