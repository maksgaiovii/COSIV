using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;
using Google.Apis.Auth.OAuth2;
using Google.Apis.Services;
using CalService = Google.Apis.Calendar.v3.CalendarService;
using EventsResource = Google.Apis.Calendar.v3.EventsResource;
using GEvent = Google.Apis.Calendar.v3.Data.Event;
using GEventDateTime = Google.Apis.Calendar.v3.Data.EventDateTime;

namespace COSIV.Services;

public class GoogleCalendarService(IMongoRepository<IntegrationTokens> tokenRepo) : IGoogleCalendarService
{
    private const string CalendarId = "primary";

    private async Task<CalService> BuildServiceAsync(CancellationToken ct)
    {
        var token = (await tokenRepo.GetAllAsync(ct))
            .FirstOrDefault(t => t.Provider == YouTubeService.Provider)
            ?? throw new InvalidOperationException("Google not authenticated.");

        var credential = GoogleCredential
            .FromAccessToken(token.AccessToken)
            .CreateScoped(CalService.Scope.Calendar);

        return new CalService(new BaseClientService.Initializer
        {
            HttpClientInitializer = credential,
            ApplicationName = "COSIV"
        });
    }

    private static CalendarEventDto ToDto(GEvent ev) => new(
        ev.Id,
        ev.Summary ?? string.Empty,
        ev.Description ?? string.Empty,
        ev.Start?.DateTimeDateTimeOffset?.UtcDateTime ?? default,
        ev.End?.DateTimeDateTimeOffset?.UtcDateTime ?? default,
        ev.HtmlLink ?? string.Empty
    );

    private static GEventDateTime ToEventDateTime(DateTime dt) =>
        new() { DateTimeDateTimeOffset = new DateTimeOffset(dt.ToUniversalTime(), TimeSpan.Zero), TimeZone = "UTC" };

    public async Task<List<CalendarEventDto>> GetEventsAsync(DateTime start, DateTime end, CancellationToken ct = default)
    {
        using var svc = await BuildServiceAsync(ct);
        var req = svc.Events.List(CalendarId);
        req.TimeMinDateTimeOffset = new DateTimeOffset(start.ToUniversalTime(), TimeSpan.Zero);
        req.TimeMaxDateTimeOffset = new DateTimeOffset(end.ToUniversalTime(), TimeSpan.Zero);
        req.SingleEvents = true;
        req.OrderBy = EventsResource.ListRequest.OrderByEnum.StartTime;

        var response = await req.ExecuteAsync(ct);
        return response.Items?.Select(ToDto).ToList() ?? [];
    }

    public async Task<CalendarEventDto> CreateEventAsync(CreateEventDto dto, CancellationToken ct = default)
    {
        using var svc = await BuildServiceAsync(ct);
        var ev = new GEvent
        {
            Summary = dto.Summary,
            Description = dto.Description,
            Start = ToEventDateTime(dto.Start),
            End = ToEventDateTime(dto.End)
        };
        var created = await svc.Events.Insert(ev, CalendarId).ExecuteAsync(ct);
        return ToDto(created);
    }

    public async Task<CalendarEventDto> UpdateEventAsync(string eventId, UpdateEventDto dto, CancellationToken ct = default)
    {
        using var svc = await BuildServiceAsync(ct);
        var ev = new GEvent
        {
            Summary = dto.Summary,
            Description = dto.Description,
            Start = ToEventDateTime(dto.Start),
            End = ToEventDateTime(dto.End)
        };
        var updated = await svc.Events.Update(ev, CalendarId, eventId).ExecuteAsync(ct);
        return ToDto(updated);
    }

    public async Task DeleteEventAsync(string eventId, CancellationToken ct = default)
    {
        using var svc = await BuildServiceAsync(ct);
        await svc.Events.Delete(CalendarId, eventId).ExecuteAsync(ct);
    }

    public async Task<List<CalendarEventDto>> BatchCreateEventsAsync(List<CreateEventDto> events, CancellationToken ct = default)
    {
        using var svc = await BuildServiceAsync(ct);
        var results = new List<CalendarEventDto>(events.Count);
        foreach (var dto in events)
        {
            var ev = new GEvent
            {
                Summary     = dto.Summary,
                Description = dto.Description,
                Start       = ToEventDateTime(dto.Start),
                End         = ToEventDateTime(dto.End)
            };
            var created = await svc.Events.Insert(ev, CalendarId).ExecuteAsync(ct);
            results.Add(ToDto(created));
        }
        return results;
    }
}
