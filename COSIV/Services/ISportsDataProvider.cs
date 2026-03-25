using COSIV.DTOs;

namespace COSIV.Services;

public interface ISportsDataProvider
{
    Task<List<SportsEventDto>> FetchUpcomingEventsAsync(string sport, DateTime from, DateTime to, CancellationToken ct = default);
    Task<List<string>> GetAllSportsAsync(CancellationToken ct = default);
    Task<List<string>> GetLeaguesBySportAsync(string sport, CancellationToken ct = default);
    Task<List<string>> GetTeamsByLeagueAsync(string league, CancellationToken ct = default);
}
