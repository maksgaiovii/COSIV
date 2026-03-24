using COSIV.DTOs;
using COSIV.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace COSIV.Controllers;

[ApiController]
[Route("api/v1/assistant")]
[Authorize]
public class AiAssistantController(
    IAssistantService assistantService,
    IGoogleCalendarService calendarService) : ControllerBase
{
    [HttpGet("daily")]
    public async Task<IActionResult> GetDailyInsight(CancellationToken ct)
    {
        var insight = await assistantService.GetDailyInsightAsync(ct);
        return Ok(insight);
    }

    [HttpPost("schedule/generate")]
    public async Task<IActionResult> GenerateSchedule([FromBody] GenerateScheduleRequest request, CancellationToken ct)
    {
        var userId = User.FindFirst("userId")?.Value ?? string.Empty;
        var schedule = await assistantService.GenerateDailyScheduleAsync(userId, request.TargetDate, ct);
        return Ok(schedule);
    }

    [HttpPost("schedule/sync")]
    public async Task<IActionResult> SyncSchedule([FromBody] SyncScheduleRequest request, CancellationToken ct)
    {
        var targetDate = request.TargetDate.Date;
        var events = request.Slots.Select(slot =>
        {
            var start = ParseSlotTime(targetDate, slot.StartTime);
            var end   = ParseSlotTime(targetDate, slot.EndTime);
            return new CreateEventDto(slot.Title, slot.Description, start, end);
        }).ToList();

        var created = await calendarService.BatchCreateEventsAsync(events, ct);
        return Ok(created);
    }

    private static DateTime ParseSlotTime(DateTime date, string hhmm)
    {
        var parts = hhmm.Split(':');
        return date.AddHours(int.Parse(parts[0])).AddMinutes(int.Parse(parts[1]));
    }
}
