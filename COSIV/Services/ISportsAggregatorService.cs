using COSIV.DTOs;

namespace COSIV.Services;

public interface ISportsAggregatorService
{
    Task<List<SportsEventDto>> GetPersonalizedUpcomingEventsAsync(string userId, CancellationToken ct = default);
    Task<List<string>> GetAllSportsAsync(CancellationToken ct = default);
    Task<List<string>> GetLeaguesBySportAsync(string sport, CancellationToken ct = default);
    Task<List<string>> GetTeamsByLeagueAsync(string league, CancellationToken ct = default);
}
