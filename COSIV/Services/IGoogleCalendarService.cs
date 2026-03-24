using COSIV.DTOs;

namespace COSIV.Services;

public interface IGoogleCalendarService
{
    Task<List<CalendarEventDto>> GetEventsAsync(DateTime start, DateTime end, CancellationToken ct = default);
    Task<CalendarEventDto> CreateEventAsync(CreateEventDto dto, CancellationToken ct = default);
    Task<CalendarEventDto> UpdateEventAsync(string eventId, UpdateEventDto dto, CancellationToken ct = default);
    Task DeleteEventAsync(string eventId, CancellationToken ct = default);
}
