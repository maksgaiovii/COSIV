using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class AssistantService(
    IMongoRepository<DailyAiInsight> insightRepo,
    IEnergyLogService energyLogService,
    IBookService bookService,
    IPlanItemService planItemService,
    IYouTubeService youTubeService,
    IGoogleCalendarService calendarService,
    IGroqApiClient groqClient,
    ILogger<AssistantService> logger) : IAssistantService
{
    public async Task<DailyAiInsight> GetDailyInsightAsync(CancellationToken ct = default)
    {
        var today = DateTime.UtcNow.Date;
        logger.LogInformation("[Assistant] GetDailyInsightAsync started. Today={Today}", today);

        // --- Build context ---
        logger.LogDebug("[Assistant] Fetching energy logs...");
        var logs = await energyLogService.GetAllAsync(ct);
        var todayLog = logs
            .Where(l => l.Timestamp.Date == today)
            .OrderByDescending(l => l.Timestamp)
            .FirstOrDefault();
        logger.LogDebug("[Assistant] Today's energy log: {Log}",
            todayLog is null ? "none" : $"mental={todayLog.MentalEnergyLevel}, physical={todayLog.PhysicalEnergyLevel}");

        logger.LogDebug("[Assistant] Fetching books...");
        var books = (await bookService.GetAllAsync(ct))
            .Where(b => b.Status == BookStatus.Reading)
            .ToList();
        logger.LogDebug("[Assistant] Currently reading: {Count} book(s)", books.Count);

        var mental   = todayLog?.MentalEnergyLevel  ?? 0;
        var physical = todayLog?.PhysicalEnergyLevel ?? 0;

        var booksPart = books.Count > 0
            ? string.Join(",", books.Select(b => $"{b.Id}:{b.CurrentChapter ?? "?"}"))
            : "none";

        var stateString = $"Energy:{mental},{physical}|Books:{booksPart}";
        var signature   = ComputeSha256(stateString);
        logger.LogDebug("[Assistant] State string: {State}", stateString);
        logger.LogDebug("[Assistant] State signature: {Signature}", signature);

        // --- Cache check ---
        logger.LogDebug("[Assistant] Checking insight cache in DB...");
        var all    = await insightRepo.GetAllAsync(ct);
        var cached = all.FirstOrDefault(i => i.Date.Date == today && i.StateSignature == signature);
        if (cached is not null)
        {
            logger.LogInformation("[Assistant] Cache hit — returning existing insight id={Id}", cached.Id);
            return cached;
        }
        logger.LogInformation("[Assistant] Cache miss — calling Groq API...");

        // --- Build prompt ---
        var bookList = books.Count > 0
            ? string.Join(", ", books.Select(b => $"'{b.Title}' (at {b.CurrentChapter ?? "the beginning"})"))
            : "no books currently";

        var systemPrompt = "You are a concise cognitive performance assistant. Respond in exactly 2 actionable sentences. No markdown.";
        var userPrompt   = $"My mental energy today is {mental}/10, physical energy is {physical}/10. " +
                           $"I am currently reading {bookList}. What should I focus on today?";

        logger.LogDebug("[Assistant] System prompt: {Prompt}", systemPrompt);
        logger.LogDebug("[Assistant] User prompt: {Prompt}", userPrompt);

        string message;
        try
        {
            message = await groqClient.GenerateInsightAsync(systemPrompt, userPrompt, ct);
            logger.LogInformation("[Assistant] Groq response received. Length={Length}", message.Length);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "[Assistant] Groq API call failed.");
            throw;
        }

        // --- Persist & return ---
        logger.LogDebug("[Assistant] Persisting new insight to DB...");
        var insight = new DailyAiInsight
        {
            Date           = today,
            StateSignature = signature,
            Message        = message,
            CreatedAt      = DateTime.UtcNow
        };

        try
        {
            await insightRepo.CreateAsync(insight, ct);
            logger.LogInformation("[Assistant] Insight persisted with id={Id}", insight.Id);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "[Assistant] Failed to persist insight to DB.");
            throw;
        }

        return insight;
    }

    public async Task<AiScheduleResponseDto> GenerateDailyScheduleAsync(string userId, DateTime targetDate, CancellationToken ct = default)
    {
        var dayStart = targetDate.Date;
        var dayEnd   = dayStart.AddDays(1);

        logger.LogInformation("[Assistant] GenerateDailyScheduleAsync userId={UserId} date={Date}", userId, dayStart);

        // --- Aggregate context ---
        var energyLogs = await energyLogService.GetAllAsync(ct);
        var todayLog   = energyLogs
            .Where(l => l.Timestamp.Date == dayStart)
            .OrderByDescending(l => l.Timestamp)
            .FirstOrDefault();
        var mental   = todayLog?.MentalEnergyLevel  ?? 5;
        var physical = todayLog?.PhysicalEnergyLevel ?? 5;

        List<CalendarEventDto> existingEvents = [];
        try { existingEvents = await calendarService.GetEventsAsync(dayStart, dayEnd, ct); }
        catch (Exception ex) { logger.LogWarning(ex, "[Assistant] Could not fetch calendar events."); }

        var allPlans = await planItemService.GetAllAsync(ct);
        var pendingTodos = allPlans
            .Where(p => p.Type == "TodoList" && p.Checklist?.Any(c => !c.Done) == true)
            .ToList();

        var readingBooks = (await bookService.GetAllAsync(ct))
            .Where(b => b.Status == BookStatus.Reading)
            .ToList();

        List<YouTubeVideoDto> backlogVideos = [];
        try
        {
            var playlists = await youTubeService.GetMyPlaylistsAsync(ct);
            if (playlists.Count > 0)
            {
                var videos = await youTubeService.GetPlaylistVideosAsync(playlists[0].Id, ct);
                backlogVideos = videos.Take(3).ToList();
            }
        }
        catch (Exception ex) { logger.LogWarning(ex, "[Assistant] Could not fetch YouTube playlists."); }

        // --- Build prompt ---
        var existingEventsText = existingEvents.Count > 0
            ? string.Join("\n", existingEvents.Select(e => $"  - {e.Start:HH:mm}–{e.End:HH:mm}: {e.Summary}"))
            : "  None";

        var todosText = pendingTodos.Count > 0
            ? string.Join("\n", pendingTodos.Select(p =>
            {
                var items = p.Checklist!.Where(c => !c.Done).Select(c => c.Text);
                return $"  - [{p.Id}] {p.Title} (energy required: {p.RequiredEnergyLevel}/10): {string.Join(", ", items)}";
            }))
            : "  None";

        var booksText = readingBooks.Count > 0
            ? string.Join("\n", readingBooks.Select(b =>
                $"  - [{b.Id}] '{b.Title}' by {b.Author} — at {b.CurrentChapter ?? "beginning"} (energy required: {b.RequiredEnergyLevel}/10)"))
            : "  None";

        var videosText = backlogVideos.Count > 0
            ? string.Join("\n", backlogVideos.Select(v => $"  - [{v.Id}] {v.Title} (energy required: 2/10 — passive)"))
            : "  None";

        var exhaustedMode = mental < 4;

        var systemPrompt =
            "You are a Cognitive Energy Balancer. " +
            "Return a JSON object matching this exact schema: " +
            "{ \"slots\": [ { \"startTime\": \"HH:mm\", \"endTime\": \"HH:mm\", \"title\": \"string\", " +
            "\"description\": \"string\", \"sourceId\": \"string or null\", " +
            "\"sourceType\": \"Task|Video|Book|Rest|DeepWork\" } ], \"aiCommentary\": \"string\" }";

        var userPrompt = new StringBuilder();
        userPrompt.AppendLine($"User's Current State: Mental Energy: {mental}/10, Physical Energy: {physical}/10.");
        userPrompt.AppendLine($"Date: {dayStart:yyyy-MM-dd}");
        userPrompt.AppendLine();
        userPrompt.AppendLine("Existing Calendar Events (IMMOVABLE — do not overlap):");
        userPrompt.AppendLine(existingEventsText);
        userPrompt.AppendLine();
        userPrompt.AppendLine("Available Tasks:");
        userPrompt.AppendLine(todosText);
        userPrompt.AppendLine();
        userPrompt.AppendLine("Books in Progress (notice the energy required for each):");
        userPrompt.AppendLine(booksText);
        userPrompt.AppendLine();
        userPrompt.AppendLine("YouTube Backlog:");
        userPrompt.AppendLine(videosText);
        userPrompt.AppendLine();
        userPrompt.AppendLine("CRITICAL RULES:");
        userPrompt.AppendLine("1. Treat energy as currency. DO NOT schedule a task or book if its required energy is higher than the user's current Mental Energy.");

        if (exhaustedMode)
        {
            userPrompt.AppendLine("2. EXHAUSTION MODE ACTIVE (Mental Energy < 4): Schedule ONLY light, passive activities — watching a backlog video, light planning, or a 'Rest/Deep Breathing' slot. DO NOT schedule heavy reading or deep work.");
        }
        else
        {
            userPrompt.AppendLine("2. Only schedule tasks and books whose required energy is ≤ the user's current Mental Energy.");
        }

        userPrompt.AppendLine("3. There is NO mandatory requirement to include reading, videos, or tasks. Only include what safely fits their current cognitive load.");
        userPrompt.AppendLine("4. Fill gaps around existing events efficiently but leave breathing room if energy is low.");
        userPrompt.AppendLine("5. Build the schedule from 07:00 to 22:00.");
        userPrompt.AppendLine();
        userPrompt.AppendLine("In aiCommentary, briefly explain your energy-based scheduling decisions in 2 sentences.");

        logger.LogDebug("[Assistant] Schedule prompt built. Exhausted={Exhausted} Mental={Mental}. Calling Groq JSON mode...", exhaustedMode, mental);

        string json;
        try
        {
            json = await groqClient.GenerateJsonAsync(systemPrompt, userPrompt.ToString(), ct);
            logger.LogInformation("[Assistant] Groq schedule response received. Length={Length}", json.Length);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "[Assistant] Groq GenerateJsonAsync failed.");
            throw;
        }

        var options = new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true,
            Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter() }
        };
        var result  = JsonSerializer.Deserialize<AiScheduleResponseDto>(json, options)
            ?? throw new InvalidOperationException("Groq returned null or unparseable schedule JSON.");

        return result;
    }

    private static string ComputeSha256(string input)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(hash);
    }
}
