using COSIV.Services;
using Microsoft.AspNetCore.Mvc;

namespace COSIV.Controllers;

[ApiController]
[Route("api/v1/assistant")]
public class AiAssistantController(IAssistantService assistantService) : ControllerBase
{
    [HttpGet("daily")]
    public async Task<IActionResult> GetDailyInsight(CancellationToken ct)
    {
        var insight = await assistantService.GetDailyInsightAsync(ct);
        return Ok(insight);
    }
}
