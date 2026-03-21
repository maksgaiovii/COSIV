using COSIV.DTOs;
using Google.Apis.Auth.OAuth2.Responses;

namespace COSIV.Services;

public interface IYouTubeService
{
    string GetAuthorizationUrl();
    Task ExchangeCodeForTokenAsync(string code, CancellationToken ct = default);
    Task SaveTokenAsync(TokenResponse tokenResponse, CancellationToken ct = default);
    Task<List<YouTubePlaylistDto>> GetMyPlaylistsAsync(CancellationToken ct = default);
}
