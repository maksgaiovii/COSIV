using COSIV.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace COSIV.Controllers;

[ApiController]
[Route("api/v1/sports")]
[Authorize]
public class SportsController(ISportsAggregatorService aggregator) : ControllerBase
{
    [HttpGet("upcoming")]
    public async Task<IActionResult> GetUpcoming(CancellationToken ct)
    {
        var userId = User.FindFirst("userId")?.Value;
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var events = await aggregator.GetPersonalizedUpcomingEventsAsync(userId, ct);
        return Ok(events);
    }
}
