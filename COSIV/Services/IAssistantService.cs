using COSIV.DTOs;
using COSIV.Models;

namespace COSIV.Services;

public interface IAssistantService
{
    Task<DailyAiInsight> GetDailyInsightAsync(CancellationToken ct = default);
    Task<AiScheduleResponseDto> GenerateDailyScheduleAsync(string userId, DateTime targetDate, CancellationToken ct = default);
}
