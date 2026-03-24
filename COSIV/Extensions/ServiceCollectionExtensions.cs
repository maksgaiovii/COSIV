using COSIV.Models;
using COSIV.Repositories;
using COSIV.Services;
using COSIV.Settings;
using Microsoft.Extensions.Options;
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
            var client = sp.GetRequiredService<IMongoClient>();
            return client.GetDatabase(settings.DatabaseName);
        });

        services.AddScoped(typeof(IMongoRepository<>), typeof(MongoRepository<>));
        services.AddScoped<IEnergyLogService, EnergyLogService>();
        services.AddScoped<IBookService, BookService>();
        services.AddScoped<IBookInsightService, BookInsightService>();

        services.Configure<GroqApiSettings>(configuration.GetSection("GroqApi"));
        services.AddHttpClient<IGroqApiClient, GroqApiClient>();
        services.AddScoped<IAssistantService, AssistantService>();

        services.AddScoped<IYouTubeService, YouTubeService>();
        services.AddScoped<IGoogleCalendarService, GoogleCalendarService>();

        return services;
    }
}