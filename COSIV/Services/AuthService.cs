using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using COSIV.Models;
using COSIV.Repositories;
using COSIV.Settings;
using Google.Apis.Auth.OAuth2;
using Google.Apis.Auth.OAuth2.Flows;
using Google.Apis.Auth.OAuth2.Responses;
using Google.Apis.Services;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Bson;
using MongoDB.Driver;
using CalScope = Google.Apis.Calendar.v3.CalendarService.Scope;
using Oauth2Service = Google.Apis.Oauth2.v2.Oauth2Service;
using OAuthScope = Google.Apis.Oauth2.v2.Oauth2Service.Scope;
using YtScope = Google.Apis.YouTube.v3.YouTubeService.Scope;

namespace COSIV.Services;

public class AuthService(
    IConfiguration configuration,
    IMongoDatabase database,
    IMongoRepository<User> userRepo,
    IMongoRepository<IntegrationTokens> tokenRepo,
    IOptions<JwtSettings> jwtOptions) : IAuthService
{
    private const string RedirectUri = "http://localhost:5247/api/v1/auth/callback";

    // Mirrors the naming convention in MongoRepository<T>
    private static string CollectionName<T>() => typeof(T).Name.ToLower() + "s";

    private GoogleAuthorizationCodeFlow CreateFlow() =>
        new(new GoogleAuthorizationCodeFlow.Initializer
        {
            ClientSecrets = new ClientSecrets
            {
                ClientId     = configuration["YouTubeApi:ClientId"]!,
                ClientSecret = configuration["YouTubeApi:ClientSecret"]!
            },
            Scopes =
            [
                OAuthScope.UserinfoEmail,
                OAuthScope.UserinfoProfile,
                YtScope.YoutubeReadonly,
                CalScope.Calendar
            ]
        });

    public string GetLoginUrl() =>
        CreateFlow().CreateAuthorizationCodeRequest(RedirectUri).Build().AbsoluteUri;

    public async Task<string> HandleCallbackAsync(string code, CancellationToken ct = default)
    {
        // 1. Exchange code for Google tokens
        TokenResponse tokenResponse = await CreateFlow()
            .ExchangeCodeForTokenAsync("user", code, RedirectUri, ct);

        // 2. Fetch user profile
        var credential = GoogleCredential.FromAccessToken(tokenResponse.AccessToken);
        using var oauth2 = new Oauth2Service(new BaseClientService.Initializer
        {
            HttpClientInitializer = credential,
            ApplicationName       = "COSIV"
        });
        var userInfo = await oauth2.Userinfo.Get().ExecuteAsync(ct);

        // 3. Find or create User
        var allUsers = await userRepo.GetAllAsync(ct);
        var user     = allUsers.FirstOrDefault(u => u.Email == userInfo.Email);
        bool isNewUser = user is null;
        if (isNewUser)
        {
            user = new User
            {
                Id        = ObjectId.GenerateNewId().ToString(),
                Email     = userInfo.Email,
                Name      = userInfo.Name ?? userInfo.Email,
                CreatedAt = DateTime.UtcNow
            };
            await userRepo.CreateAsync(user, ct);
        }

        // 4. Migrate orphaned documents on first login (Option B — Data Migration)
        if (isNewUser)
            await MigrateOrphanedDocumentsAsync(user!.Id, ct);

        // 5. Upsert IntegrationTokens scoped to this user
        var allTokens = await tokenRepo.GetAllAsync(ct);
        var existing  = allTokens.FirstOrDefault(t => t.Provider == "Google" && t.UserId == user!.Id);
        var entity = new IntegrationTokens
        {
            Id           = existing?.Id ?? ObjectId.GenerateNewId().ToString(),
            UserId       = user!.Id,
            Provider     = "Google",
            AccessToken  = tokenResponse.AccessToken,
            RefreshToken = tokenResponse.RefreshToken ?? existing?.RefreshToken ?? string.Empty,
            ExpiresAt    = DateTime.UtcNow.AddSeconds(tokenResponse.ExpiresInSeconds ?? 3600)
        };
        if (existing is null)
            await tokenRepo.CreateAsync(entity, ct);
        else
            await tokenRepo.UpdateAsync(entity.Id, entity, ct);

        // 6. Issue internal JWT
        return GenerateJwt(user.Id);
    }

    /// <summary>
    /// On a user's very first login, claim all pre-existing orphaned documents
    /// (those with a null/empty UserId) by stamping them with the new User.Id.
    /// Uses UpdateMany directly on IMongoDatabase to avoid polluting
    /// IMongoRepository&lt;T&gt; with a bulk-update method for a one-time migration.
    /// </summary>
    private async Task MigrateOrphanedDocumentsAsync(string userId, CancellationToken ct)
    {
        // Matches documents where UserId field is missing, null, or empty string
        var orphanFilter = Builders<BsonDocument>.Filter.Or(
            Builders<BsonDocument>.Filter.Exists("UserId", false),
            Builders<BsonDocument>.Filter.Eq("UserId", BsonNull.Value),
            Builders<BsonDocument>.Filter.Eq("UserId", string.Empty)
        );
        var setUserId = Builders<BsonDocument>.Update.Set("UserId", userId);

        await Task.WhenAll(
            database.GetCollection<BsonDocument>(CollectionName<EnergyLog>())
                    .UpdateManyAsync(orphanFilter, setUserId, cancellationToken: ct),
            database.GetCollection<BsonDocument>(CollectionName<Book>())
                    .UpdateManyAsync(orphanFilter, setUserId, cancellationToken: ct),
            database.GetCollection<BsonDocument>(CollectionName<BookInsight>())
                    .UpdateManyAsync(orphanFilter, setUserId, cancellationToken: ct),
            database.GetCollection<BsonDocument>(CollectionName<DailyAiInsight>())
                    .UpdateManyAsync(orphanFilter, setUserId, cancellationToken: ct)
        );
    }

    private string GenerateJwt(string userId)
    {
        var settings = jwtOptions.Value;
        var key      = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(settings.Key));
        var creds    = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer:             settings.Issuer,
            audience:           settings.Audience,
            claims:             [new Claim("userId", userId)],
            expires:            DateTime.UtcNow.AddDays(7),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
