using COSIV.Models;

namespace COSIV.Services;

public interface IAssistantService
{
    Task<DailyAiInsight> GetDailyInsightAsync(CancellationToken ct = default);
}
