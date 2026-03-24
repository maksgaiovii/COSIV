using COSIV.DTOs;
using COSIV.Services;
using Microsoft.AspNetCore.Mvc;

namespace COSIV.Controllers;

[ApiController]
[Route("api/v1/calendar")]
public class CalendarController(IGoogleCalendarService calendarService) : ControllerBase
{
    [HttpGet("events")]
    public async Task<IActionResult> GetEvents(
        [FromQuery] DateTime start,
        [FromQuery] DateTime end,
        CancellationToken ct) =>
        Ok(await calendarService.GetEventsAsync(start, end, ct));

    [HttpPost("events")]
    public async Task<IActionResult> CreateEvent([FromBody] CreateEventDto dto, CancellationToken ct)
    {
        var created = await calendarService.CreateEventAsync(dto, ct);
        return CreatedAtAction(nameof(GetEvents), new { start = created.Start, end = created.End }, created);
    }

    [HttpPut("events/{id}")]
    public async Task<IActionResult> UpdateEvent(string id, [FromBody] UpdateEventDto dto, CancellationToken ct) =>
        Ok(await calendarService.UpdateEventAsync(id, dto, ct));

    [HttpDelete("events/{id}")]
    public async Task<IActionResult> DeleteEvent(string id, CancellationToken ct)
    {
        await calendarService.DeleteEventAsync(id, ct);
        return NoContent();
    }
}
