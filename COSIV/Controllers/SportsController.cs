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

    [HttpGet("metadata/sports")]
    public async Task<IActionResult> GetSports(CancellationToken ct) =>
        Ok(await aggregator.GetAllSportsAsync(ct));

    [HttpGet("metadata/leagues")]
    public async Task<IActionResult> GetLeagues([FromQuery] string sport, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(sport)) return BadRequest("sport query param is required.");
        return Ok(await aggregator.GetLeaguesBySportAsync(sport, ct));
    }

    [HttpGet("metadata/teams")]
    public async Task<IActionResult> GetTeams([FromQuery] string league, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(league)) return BadRequest("league query param is required.");
        return Ok(await aggregator.GetTeamsByLeagueAsync(league, ct));
    }
}
