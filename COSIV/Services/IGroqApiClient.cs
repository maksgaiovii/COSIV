namespace COSIV.Services;

public interface IGroqApiClient
{
    Task<string> GenerateInsightAsync(string systemPrompt, string userPrompt, CancellationToken ct = default);
    Task<string> GenerateJsonAsync(string systemPrompt, string userPrompt, CancellationToken ct = default);
}
