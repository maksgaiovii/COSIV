using COSIV.DTOs;

namespace COSIV.Services;

public interface ISportsDataProvider
{
    Task<List<string>> GetAllSportsAsync(CancellationToken ct = default);
    Task<List<string>> GetLeaguesBySportAsync(string sportGroup, CancellationToken ct = default);
    Task<List<string>> GetTeamsByLeagueAsync(string leagueTitle, CancellationToken ct = default);

    /// <summary>Fetch upcoming events for a specific league (matched by sport_title).</summary>
    Task<List<SportsEventDto>> FetchEventsByLeagueTitleAsync(string leagueTitle, DateTime from, DateTime to, CancellationToken ct = default);

    /// <summary>Fetch upcoming events for ALL leagues within a sport group.</summary>
    Task<List<SportsEventDto>> FetchEventsBySportGroupAsync(string sportGroup, DateTime from, DateTime to, CancellationToken ct = default);

    /// <summary>Fetch upcoming events by exact sport key (e.g. basketball_nba). Allows direct key-based queries without title resolution.</summary>
    Task<List<SportsEventDto>> FetchEventsBySportKeyAsync(string sportKey, DateTime from, DateTime to, CancellationToken ct = default);
}
