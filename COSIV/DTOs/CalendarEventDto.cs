namespace COSIV.DTOs;

public record CalendarEventDto(
    string Id,
    string Summary,
    string Description,
    DateTime Start,
    DateTime End,
    string HtmlLink
);

public record CreateEventDto(
    string Summary,
    string Description,
    DateTime Start,
    DateTime End
);

public record UpdateEventDto(
    string Summary,
    string Description,
    DateTime Start,
    DateTime End
);
