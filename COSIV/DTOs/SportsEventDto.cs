namespace COSIV.DTOs;

public record SportsEventDto(
    string   Id,
    string   Sport,
    string   League,
    string   HomeTeam,
    string   AwayTeam,
    DateTime MatchDate,
    string   Status       // "Upcoming" | "Live" | "Finished"
)
{
    /// <summary>True when this event was appended as a popular-events fallback, not a preference match.</summary>
    public bool IsPopularFallback { get; init; } = false;
}
