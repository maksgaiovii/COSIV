using COSIV.DTOs;

namespace COSIV.Services;

public interface IYouTubeService
{
    string GetAuthorizationUrl();
    Task ExchangeCodeForTokenAsync(string code, CancellationToken ct = default);
    Task<List<YouTubePlaylistDto>> GetMyPlaylistsAsync(CancellationToken ct = default);
}
