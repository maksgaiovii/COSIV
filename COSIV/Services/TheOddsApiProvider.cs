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
    private static readonly JsonSerializerOptions JsonOpts = new() { PropertyNameCaseInsensitive = true };

    private const string BaseUrl          = "https://api.the-odds-api.com";
    private const string CacheSports      = "odds:sports";
    private const string CacheEventsKey   = "odds:events:";

    private string ApiKey => configuration["SportsApis:TheOddsApiKey"]
        ?? throw new InvalidOperationException("SportsApis:TheOddsApiKey is not configured.");

    // ── Response models ───────────────────────────────────────────────────────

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

    // ── ISportsDataProvider — metadata ────────────────────────────────────────

    public async Task<List<string>> GetAllSportsAsync(CancellationToken ct = default)
    {
        var sports = await GetCachedSportsAsync(ct);
        return sports.Select(s => s.Group).Distinct(StringComparer.OrdinalIgnoreCase).OrderBy(g => g).ToList();
    }

    public async Task<List<string>> GetLeaguesBySportAsync(string sportGroup, CancellationToken ct = default)
    {
        var sports = await GetCachedSportsAsync(ct);
        return sports
            .Where(s => string.Equals(s.Group, sportGroup, StringComparison.OrdinalIgnoreCase))
            .Select(s => s.Title)
            .OrderBy(t => t)
            .ToList();
    }

    public async Task<List<string>> GetTeamsByLeagueAsync(string leagueTitle, CancellationToken ct = default)
    {
        var sports = await GetCachedSportsAsync(ct);
        var sport  = sports.FirstOrDefault(s => string.Equals(s.Title, leagueTitle, StringComparison.OrdinalIgnoreCase));
        if (sport is null) return [];

        var events = await GetCachedEventsAsync(sport.Key, ct);
        return events
            .SelectMany(e => new[] { e.HomeTeam, e.AwayTeam })
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(t => t)
            .ToList();
    }

    // ── ISportsDataProvider — events ──────────────────────────────────────────

    public async Task<List<SportsEventDto>> FetchEventsByLeagueTitleAsync(
        string leagueTitle, DateTime from, DateTime to, CancellationToken ct = default)
    {
        var sports    = await GetCachedSportsAsync(ct);
        var sportMeta = sports.FirstOrDefault(s => string.Equals(s.Title, leagueTitle, StringComparison.OrdinalIgnoreCase));
        if (sportMeta is null)
        {
            logger.LogWarning("[OddsApi] No sport key for league '{League}'.", leagueTitle);
            return [];
        }

        return (await GetCachedEventsAsync(sportMeta.Key, ct))
            .Where(e => e.CommenceTime >= from && e.CommenceTime <= to)
            .Select(e => MapToDto(e, sportMeta.Group))
            .ToList();
    }

    public async Task<List<SportsEventDto>> FetchEventsBySportGroupAsync(
        string sportGroup, DateTime from, DateTime to, CancellationToken ct = default)
    {
        var sports      = await GetCachedSportsAsync(ct);
        var keysInGroup = sports
            .Where(s => string.Equals(s.Group, sportGroup, StringComparison.OrdinalIgnoreCase))
            .ToList();

        if (keysInGroup.Count == 0)
        {
            logger.LogWarning("[OddsApi] No sport keys for group '{Group}'.", sportGroup);
            return [];
        }

        var fetchTasks = keysInGroup.Select(s => GetCachedEventsAsync(s.Key, ct));
        var allRaw     = await Task.WhenAll(fetchTasks);

        return allRaw
            .SelectMany((events, i) => events
                .Where(e => e.CommenceTime >= from && e.CommenceTime <= to)
                .Select(e => MapToDto(e, keysInGroup[i].Group)))
            .ToList();
    }

    public async Task<List<SportsEventDto>> FetchEventsBySportKeyAsync(
        string sportKey, DateTime from, DateTime to, CancellationToken ct = default)
    {
        var sports = await GetCachedSportsAsync(ct);
        var group  = sports.FirstOrDefault(s => s.Key == sportKey)?.Group ?? sportKey;
        return (await GetCachedEventsAsync(sportKey, ct))
            .Where(e => e.CommenceTime >= from && e.CommenceTime <= to)
            .Select(e => MapToDto(e, group))
            .ToList();
    }

    // ── Cache helpers ─────────────────────────────────────────────────────────

    internal async Task<List<OddsApiSport>> GetCachedSportsAsync(CancellationToken ct)
    {
        if (cache.TryGetValue(CacheSports, out List<OddsApiSport>? hit)) return hit!;

        logger.LogInformation("[OddsApi] Fetching sports list.");
        var response = await http.GetAsync($"{BaseUrl}/v4/sports/?apiKey={ApiKey}", ct);
        response.EnsureSuccessStatusCode();

        var sports = JsonSerializer.Deserialize<List<OddsApiSport>>(
            await response.Content.ReadAsStringAsync(ct), JsonOpts) ?? [];
        var active = sports.Where(s => s.Active).ToList();

        cache.Set(CacheSports, active, TimeSpan.FromHours(24));
        logger.LogInformation("[OddsApi] Cached {Count} active sports for 24 h.", active.Count);
        return active;
    }

    private async Task<List<OddsApiEvent>> GetCachedEventsAsync(string sportKey, CancellationToken ct)
    {
        var key = $"{CacheEventsKey}{sportKey}";
        if (cache.TryGetValue(key, out List<OddsApiEvent>? hit)) return hit!;

        logger.LogInformation("[OddsApi] Fetching events for '{Key}'.", sportKey);
        var response = await http.GetAsync($"{BaseUrl}/v4/sports/{sportKey}/events?apiKey={ApiKey}", ct);
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("[OddsApi] {Status} for '{Key}'.", response.StatusCode, sportKey);
            return [];
        }

        var events = JsonSerializer.Deserialize<List<OddsApiEvent>>(
            await response.Content.ReadAsStringAsync(ct), JsonOpts) ?? [];

        cache.Set(key, events, TimeSpan.FromHours(12));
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
