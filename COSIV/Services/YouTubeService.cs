using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;
using Google.Apis.Auth.OAuth2;
using Google.Apis.Auth.OAuth2.Flows;
using Google.Apis.Auth.OAuth2.Responses;
using Google.Apis.Services;
using CalScope = Google.Apis.Calendar.v3.CalendarService.Scope;
using YtService = Google.Apis.YouTube.v3.YouTubeService;
using YtScope = Google.Apis.YouTube.v3.YouTubeService.Scope;

namespace COSIV.Services;

public class YouTubeService(IConfiguration configuration, IMongoRepository<IntegrationTokens> tokenRepo) : IYouTubeService
{
    internal const string Provider = "Google";
    private const string RedirectUri = "http://localhost:5247/api/v1/youtube/callback";

    private GoogleAuthorizationCodeFlow CreateFlow() =>
        new(new GoogleAuthorizationCodeFlow.Initializer
        {
            ClientSecrets = new ClientSecrets
            {
                ClientId = configuration["YouTubeApi:ClientId"]!,
                ClientSecret = configuration["YouTubeApi:ClientSecret"]!
            },
            Scopes = [YtScope.YoutubeReadonly, CalScope.Calendar]
        });

    public string GetAuthorizationUrl() =>
        CreateFlow().CreateAuthorizationCodeRequest(RedirectUri).Build().AbsoluteUri;

    public async Task ExchangeCodeForTokenAsync(string code, CancellationToken ct = default)
    {
        var flow = CreateFlow();
        TokenResponse tokenResponse = await flow.ExchangeCodeForTokenAsync("user", code, RedirectUri, ct);
        await SaveTokenAsync(tokenResponse, ct);
    }

    public async Task SaveTokenAsync(TokenResponse tokenResponse, CancellationToken ct = default)
    {
        var existing = (await tokenRepo.GetAllAsync(ct))
            .FirstOrDefault(t => t.Provider == Provider);

        var entity = new IntegrationTokens
        {
            Id = existing?.Id ?? MongoDB.Bson.ObjectId.GenerateNewId().ToString(),
            Provider = Provider,
            AccessToken = tokenResponse.AccessToken,
            RefreshToken = tokenResponse.RefreshToken ?? existing?.RefreshToken ?? string.Empty,
            ExpiresAt = DateTime.UtcNow.AddSeconds(tokenResponse.ExpiresInSeconds ?? 3600)
        };

        if (existing is null)
            await tokenRepo.CreateAsync(entity, ct);
        else
            await tokenRepo.UpdateAsync(entity.Id, entity, ct);
    }

    public async Task<List<YouTubePlaylistDto>> GetMyPlaylistsAsync(CancellationToken ct = default)
    {
        var token = (await tokenRepo.GetAllAsync(ct))
            .FirstOrDefault(t => t.Provider == Provider)
            ?? throw new InvalidOperationException("Google not authenticated.");

        var credential = GoogleCredential
            .FromAccessToken(token.AccessToken)
            .CreateScoped(YtScope.YoutubeReadonly);

        using var yt = new YtService(new Google.Apis.Services.BaseClientService.Initializer
        {
            HttpClientInitializer = credential,
            ApplicationName = "COSIV"
        });

        var req = yt.Playlists.List("snippet");
        req.Mine = true;
        req.MaxResults = 50;

        var response = await req.ExecuteAsync(ct);

        return response.Items
            .Select(p => new YouTubePlaylistDto(
                p.Id,
                p.Snippet.Title,
                p.Snippet.Description,
                p.Snippet.Thumbnails?.Default__?.Url ?? string.Empty
            ))
            .ToList();
    }

    public async Task<List<YouTubeVideoDto>> GetPlaylistVideosAsync(string playlistId, CancellationToken ct = default)
    {
        var token = (await tokenRepo.GetAllAsync(ct))
            .FirstOrDefault(t => t.Provider == Provider)
            ?? throw new InvalidOperationException("Google not authenticated.");

        var credential = GoogleCredential
            .FromAccessToken(token.AccessToken)
            .CreateScoped(YtScope.YoutubeReadonly);

        using var yt = new YtService(new BaseClientService.Initializer
        {
            HttpClientInitializer = credential,
            ApplicationName = "COSIV"
        });

        var req = yt.PlaylistItems.List("snippet");
        req.PlaylistId = playlistId;
        req.MaxResults = 50;

        var response = await req.ExecuteAsync(ct);

        return response.Items
            .Select(i => new YouTubeVideoDto(
                i.Snippet.ResourceId.VideoId,
                i.Snippet.Title,
                i.Snippet.Description,
                i.Snippet.Thumbnails?.Medium?.Url ?? i.Snippet.Thumbnails?.Default__?.Url ?? string.Empty,
                $"https://www.youtube.com/watch?v={i.Snippet.ResourceId.VideoId}"
            ))
            .ToList();
    }
}
