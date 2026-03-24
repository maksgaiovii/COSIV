using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using COSIV.Settings;
using Microsoft.Extensions.Options;

namespace COSIV.Services;

public class GroqApiClient(HttpClient httpClient, IOptions<GroqApiSettings> options, ILogger<GroqApiClient> logger) : IGroqApiClient
{
    private readonly GroqApiSettings _settings = options.Value;

    public async Task<string> GenerateInsightAsync(string systemPrompt, string userPrompt, CancellationToken ct = default)
    {
        // Diagnostics — mask key, show first 8 chars only
        var keyPreview = string.IsNullOrEmpty(_settings.ApiKey)
            ? "<NULL OR EMPTY>"
            : _settings.ApiKey[..Math.Min(8, _settings.ApiKey.Length)] + "...";

        logger.LogDebug("[Groq] URL:   {Url}", _settings.BaseUrl);
        logger.LogDebug("[Groq] Model: {Model}", _settings.Model);
        logger.LogDebug("[Groq] Key preview: {Key}", keyPreview);

        var payload = new
        {
            model = _settings.Model,
            messages = new[]
            {
                new { role = "system", content = systemPrompt },
                new { role = "user",   content = userPrompt }
            }
        };

        var request = new HttpRequestMessage(HttpMethod.Post, _settings.BaseUrl)
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _settings.ApiKey);

        var response = await httpClient.SendAsync(request, ct);

        if (!response.IsSuccessStatusCode)
        {
            var body = await response.Content.ReadAsStringAsync(ct);
            logger.LogError("[Groq] HTTP {Status}. Response body: {Body}", (int)response.StatusCode, body);
        }

        response.EnsureSuccessStatusCode();

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        return doc.RootElement
            .GetProperty("choices")[0]
            .GetProperty("message")
            .GetProperty("content")
            .GetString() ?? string.Empty;
    }

    public async Task<string> GenerateJsonAsync(string systemPrompt, string userPrompt, CancellationToken ct = default)
    {
        var fullSystem = systemPrompt +
            "\n\nCRITICAL: You must respond ONLY with valid JSON. Do not include markdown code blocks, backticks, or any text outside the JSON object.";

        var payload = new
        {
            model = _settings.Model,
            messages = new[]
            {
                new { role = "system", content = fullSystem },
                new { role = "user",   content = userPrompt }
            },
            response_format = new { type = "json_object" }
        };

        var request = new HttpRequestMessage(HttpMethod.Post, _settings.BaseUrl)
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _settings.ApiKey);

        var response = await httpClient.SendAsync(request, ct);

        if (!response.IsSuccessStatusCode)
        {
            var body = await response.Content.ReadAsStringAsync(ct);
            logger.LogError("[Groq] GenerateJsonAsync HTTP {Status}. Response: {Body}", (int)response.StatusCode, body);
        }

        response.EnsureSuccessStatusCode();

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        return doc.RootElement
            .GetProperty("choices")[0]
            .GetProperty("message")
            .GetProperty("content")
            .GetString() ?? string.Empty;
    }

    public async Task<int> EstimateBookComplexityAsync(string title, string author, CancellationToken ct = default)
    {
        const string systemPrompt =
            "You are a cognitive load estimator. Your ONLY job is to return a single integer from 1 to 10 " +
            "representing the mental energy required to read a specific book. " +
            "1 = very easy/light reading, 5 = average novel/business book, " +
            "10 = extremely dense academic/technical material (like 'Clean Code' or math textbooks). " +
            "Output strictly the integer, no text, no formatting, no markdown.";

        var userPrompt = $"Book: {title} by {author}.";

        string raw;
        try
        {
            raw = await GenerateInsightAsync(systemPrompt, userPrompt, ct);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "[Groq] EstimateBookComplexityAsync failed for '{Title}'. Returning default 5.", title);
            return 5;
        }

        var trimmed = raw.Trim();
        if (int.TryParse(trimmed, out var complexity) && complexity is >= 1 and <= 10)
            return complexity;

        logger.LogWarning("[Groq] EstimateBookComplexityAsync: could not parse '{Raw}' as int for '{Title}'. Returning default 5.", trimmed, title);
        return 5;
    }
}
