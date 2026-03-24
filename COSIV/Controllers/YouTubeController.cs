using COSIV.Services;
using Microsoft.AspNetCore.Mvc;

namespace COSIV.Controllers;

[ApiController]
[Route("api/v1/youtube")]
public class YouTubeController(IYouTubeService youTubeService) : ControllerBase
{
    [HttpGet("auth-url")]
    public IActionResult GetAuthUrl() => Ok(new { url = youTubeService.GetAuthorizationUrl() });

    [HttpGet("callback")]
    public async Task<IActionResult> Callback([FromQuery] string code, CancellationToken ct)
    {
        await youTubeService.ExchangeCodeForTokenAsync(code, ct);
        return Redirect("http://localhost:4200/focus");
    }

    [HttpGet("playlists")]
    public async Task<IActionResult> GetPlaylists(CancellationToken ct) =>
        Ok(await youTubeService.GetMyPlaylistsAsync(ct));

    [HttpGet("playlists/{playlistId}/videos")]
    public async Task<IActionResult> GetPlaylistVideos(string playlistId, CancellationToken ct) =>
        Ok(await youTubeService.GetPlaylistVideosAsync(playlistId, ct));
}
