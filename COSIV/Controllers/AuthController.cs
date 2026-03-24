using COSIV.Services;
using Microsoft.AspNetCore.Mvc;

namespace COSIV.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(IAuthService authService) : ControllerBase
{
    [HttpGet("login-url")]
    public IActionResult GetLoginUrl() => Ok(new { url = authService.GetLoginUrl() });

    [HttpGet("callback")]
    public async Task<IActionResult> Callback([FromQuery] string code, CancellationToken ct)
    {
        var jwt = await authService.HandleCallbackAsync(code, ct);
        return Redirect($"http://localhost:4200/login/success?token={jwt}");
    }
}
