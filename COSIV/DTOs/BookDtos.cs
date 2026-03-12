using COSIV.Models;

namespace COSIV.DTOs;

public record BookDto(
    string Id,
    string Title,
    string Author,
    BookStatus Status,
    int RequiredEnergyLevel,
    string? CurrentChapter
);

public record CreateBookDto(
    string Title,
    string Author,
    BookStatus Status,
    int RequiredEnergyLevel
);

public record UpdateBookDto(
    string Title,
    string Author,
    BookStatus Status,
    int RequiredEnergyLevel,
    string? CurrentChapter
);
