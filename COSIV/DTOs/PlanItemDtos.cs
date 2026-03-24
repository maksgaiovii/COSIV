namespace COSIV.DTOs;

public record ChecklistItemDto(string Text, bool Done);

public record PlanItemDto(
    string Id,
    string Title,
    string Type,
    string? Content,
    List<ChecklistItemDto>? Checklist,
    string? Color,
    bool IsPinned,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record CreatePlanItemDto(
    string Title,
    string Type,
    string? Content = null,
    List<ChecklistItemDto>? Checklist = null,
    string? Color = null,
    bool IsPinned = false
);

public record UpdatePlanItemDto(
    string Title,
    string Type,
    string? Content,
    List<ChecklistItemDto>? Checklist,
    string? Color,
    bool IsPinned
);
