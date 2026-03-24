using System.Text;
using COSIV.Models;
using COSIV.Repositories;
using COSIV.Services;
using COSIV.Settings;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;

namespace COSIV.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddMongoDbServices(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<MongoDbSettings>(configuration.GetSection(nameof(MongoDbSettings)));

        services.AddSingleton<IMongoClient>(sp =>
        {
            var settings = sp.GetRequiredService<IOptions<MongoDbSettings>>().Value;
            return new MongoClient(settings.ConnectionString);
        });

        services.AddScoped(sp =>
        {
            var settings = sp.GetRequiredService<IOptions<MongoDbSettings>>().Value;
            var client   = sp.GetRequiredService<IMongoClient>();
            return client.GetDatabase(settings.DatabaseName);
        });

        services.AddScoped(typeof(IMongoRepository<>), typeof(MongoRepository<>));
        services.AddScoped<IEnergyLogService, EnergyLogService>();
        services.AddScoped<IBookService, BookService>();
        services.AddScoped<IBookInsightService, BookInsightService>();
        services.AddScoped<IPlanItemService, PlanItemService>();

        services.Configure<GroqApiSettings>(configuration.GetSection("GroqApi"));
        services.AddHttpClient<IGroqApiClient, GroqApiClient>();
        services.AddScoped<IAssistantService, AssistantService>();

        services.AddScoped<IYouTubeService, YouTubeService>();
        services.AddScoped<IGoogleCalendarService, GoogleCalendarService>();
        services.AddScoped<IAuthService, AuthService>();

        // Sports Tracker
        services.AddHttpClient<TheSportsDbProvider>();
        services.AddScoped<ISportsDataProvider, TheSportsDbProvider>();
        services.AddScoped<ISportsDataProvider, MockSportsProvider>();
        services.AddScoped<ISportsAggregatorService, SportsAggregatorService>();

        return services;
    }

    public static IServiceCollection AddJwtAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<JwtSettings>(configuration.GetSection("Jwt"));

        var jwtSection = configuration.GetSection("Jwt");
        var key        = Encoding.UTF8.GetBytes(jwtSection["Key"]!);

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer           = true,
                    ValidateAudience         = true,
                    ValidateLifetime         = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer              = jwtSection["Issuer"],
                    ValidAudience            = jwtSection["Audience"],
                    IssuerSigningKey         = new SymmetricSecurityKey(key)
                };
            });

        services.AddAuthorization();

        return services;
    }
}
