using COSIV.DTOs;

namespace COSIV.Services;

public interface ISportsAggregatorService
{
    Task<List<SportsEventDto>> GetPersonalizedUpcomingEventsAsync(string userId, CancellationToken ct = default);
}
