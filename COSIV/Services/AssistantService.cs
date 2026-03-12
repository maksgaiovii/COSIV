using System.Security.Cryptography;
using System.Text;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class AssistantService(
    IMongoRepository<DailyAiInsight> insightRepo,
    IEnergyLogService energyLogService,
    IBookService bookService,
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

    private static string ComputeSha256(string input)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(hash);
    }
}
