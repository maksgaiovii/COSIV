using COSIV.Models;
using COSIV.Repositories;
using COSIV.Services;
using Google.Apis.Auth.OAuth2.Responses;
using Microsoft.Extensions.Configuration;
using Moq;

namespace COSIV.Tests.Services;

public class YouTubeServiceTests
{
    private const string ClientId = "test-client-id";
    private const string ClientSecret = "test-client-secret";
    private const string RedirectUri = "http://localhost:5247/api/v1/youtube/callback";

    private readonly Mock<IMongoRepository<IntegrationTokens>> _mockRepo = new();
    private readonly YouTubeService _sut;

    public YouTubeServiceTests()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["YouTubeApi:ClientId"] = ClientId,
                ["YouTubeApi:ClientSecret"] = ClientSecret
            })
            .Build();

        _sut = new YouTubeService(config, _mockRepo.Object);
    }

    [Fact]
    public void GetAuthorizationUrl_ReturnsGoogleOAuthUrl_WithClientIdAndRedirectUri()
    {
        var url = _sut.GetAuthorizationUrl();

        Assert.Contains("accounts.google.com", url);
        Assert.Contains(ClientId, url);
        Assert.Contains(Uri.EscapeDataString(RedirectUri), url);
        Assert.Contains("youtube.readonly", url);
        Assert.Contains("calendar", url);
    }

    [Fact]
    public async Task SaveTokenAsync_WhenNoExistingToken_CallsCreateAsync()
    {
        _mockRepo.Setup(r => r.GetAllAsync(default))
            .ReturnsAsync([]);

        var tokenResponse = new TokenResponse
        {
            AccessToken = "access-token-new",
            RefreshToken = "refresh-token-new",
            ExpiresInSeconds = 3600
        };

        await _sut.SaveTokenAsync(tokenResponse);

        _mockRepo.Verify(r => r.CreateAsync(
            It.Is<IntegrationTokens>(t =>
                t.Provider == "Google" &&
                t.AccessToken == "access-token-new" &&
                t.RefreshToken == "refresh-token-new"),
            default), Times.Once);

        _mockRepo.Verify(r => r.UpdateAsync(It.IsAny<string>(), It.IsAny<IntegrationTokens>(), default), Times.Never);
    }

    [Fact]
    public async Task SaveTokenAsync_WhenTokenExists_CallsUpdateAsync_WithExistingId()
    {
        var existingId = MongoDB.Bson.ObjectId.GenerateNewId().ToString();
        var existing = new IntegrationTokens
        {
            Id = existingId,
            Provider = "Google",
            AccessToken = "old-access",
            RefreshToken = "old-refresh",
            ExpiresAt = DateTime.UtcNow.AddHours(-1)
        };

        _mockRepo.Setup(r => r.GetAllAsync(default))
            .ReturnsAsync([existing]);

        var tokenResponse = new TokenResponse
        {
            AccessToken = "new-access-token",
            RefreshToken = "new-refresh-token",
            ExpiresInSeconds = 3600
        };

        await _sut.SaveTokenAsync(tokenResponse);

        _mockRepo.Verify(r => r.UpdateAsync(
            existingId,
            It.Is<IntegrationTokens>(t =>
                t.Id == existingId &&
                t.Provider == "Google" &&
                t.AccessToken == "new-access-token" &&
                t.RefreshToken == "new-refresh-token"),
            default), Times.Once);

        _mockRepo.Verify(r => r.CreateAsync(It.IsAny<IntegrationTokens>(), default), Times.Never);
    }

    [Fact]
    public async Task SaveTokenAsync_WhenTokenResponseHasNoRefreshToken_PreservesExistingRefreshToken()
    {
        var existingId = MongoDB.Bson.ObjectId.GenerateNewId().ToString();
        var existing = new IntegrationTokens
        {
            Id = existingId,
            Provider = "Google",
            AccessToken = "old-access",
            RefreshToken = "preserved-refresh",
            ExpiresAt = DateTime.UtcNow.AddHours(-1)
        };

        _mockRepo.Setup(r => r.GetAllAsync(default))
            .ReturnsAsync([existing]);

        var tokenResponse = new TokenResponse
        {
            AccessToken = "refreshed-access-token",
            RefreshToken = null,
            ExpiresInSeconds = 3600
        };

        await _sut.SaveTokenAsync(tokenResponse);

        _mockRepo.Verify(r => r.UpdateAsync(
            existingId,
            It.Is<IntegrationTokens>(t => t.RefreshToken == "preserved-refresh"),
            default), Times.Once);
    }

    [Fact]
    public async Task GetMyPlaylistsAsync_WhenNotAuthenticated_ThrowsInvalidOperationException()
    {
        _mockRepo.Setup(r => r.GetAllAsync(default))
            .ReturnsAsync([]);

        await Assert.ThrowsAsync<InvalidOperationException>(() => _sut.GetMyPlaylistsAsync());
    }
}
