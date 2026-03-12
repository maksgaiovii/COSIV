namespace COSIV.DTOs;

public record BookInsightDto(
    string Id,
    string BookId,
    string ChapterReference,
    string Content,
    DateTime CreatedAt
);

public record CreateBookInsightDto(
    string ChapterReference,
    string Content
);
