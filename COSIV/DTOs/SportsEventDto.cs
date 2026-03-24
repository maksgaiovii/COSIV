namespace COSIV.DTOs;

public record SportsEventDto(
    string   Id,
    string   Sport,
    string   League,
    string   HomeTeam,
    string   AwayTeam,
    DateTime MatchDate,
    string   Status       // "Upcoming" | "Live" | "Finished"
);
