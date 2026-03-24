using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class BookService(
    IMongoRepository<Book> repository,
    IGroqApiClient groqClient,
    ILogger<BookService> logger) : IBookService
{
    public async Task<IEnumerable<BookDto>> GetAllAsync(CancellationToken ct = default)
    {
        var books = await repository.GetAllAsync(ct);
        return books.Select(ToDto);
    }

    public async Task<BookDto?> GetByIdAsync(string id, CancellationToken ct = default)
    {
        var book = await repository.GetByIdAsync(id, ct);
        return book is null ? null : ToDto(book);
    }

    public async Task<BookDto> CreateAsync(CreateBookDto dto, CancellationToken ct = default)
    {
        var complexity = await groqClient.EstimateBookComplexityAsync(dto.Title, dto.Author, ct);
        logger.LogInformation("[BookService] AI estimated complexity {Complexity}/10 for '{Title}'.", complexity, dto.Title);

        var entity = new Book
        {
            Title               = dto.Title,
            Author              = dto.Author,
            Status              = dto.Status,
            RequiredEnergyLevel = complexity
        };
        await repository.CreateAsync(entity, ct);
        return ToDto(entity);
    }

    public async Task<bool> UpdateAsync(string id, UpdateBookDto dto, CancellationToken ct = default)
    {
        var existing = await repository.GetByIdAsync(id, ct);
        if (existing is null) return false;

        existing.Title = dto.Title;
        existing.Author = dto.Author;
        existing.Status = dto.Status;
        existing.RequiredEnergyLevel = dto.RequiredEnergyLevel;
        existing.CurrentChapter = dto.CurrentChapter;

        await repository.UpdateAsync(id, existing, ct);
        return true;
    }

    public async Task<bool> DeleteAsync(string id, CancellationToken ct = default)
    {
        var existing = await repository.GetByIdAsync(id, ct);
        if (existing is null) return false;

        await repository.DeleteAsync(id, ct);
        return true;
    }

    private static BookDto ToDto(Book b) =>
        new(b.Id, b.Title, b.Author, b.Status, b.RequiredEnergyLevel, b.CurrentChapter);
}
