using COSIV.DTOs;

namespace COSIV.Services;

public interface ISportsDataProvider
{
    Task<List<SportsEventDto>> FetchUpcomingEventsAsync(string sport, DateTime from, DateTime to, CancellationToken ct = default);
}
