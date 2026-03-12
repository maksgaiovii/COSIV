using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class BookInsightService(IMongoRepository<BookInsight> repository) : IBookInsightService
{
    public async Task<IEnumerable<BookInsightDto>> GetByBookIdAsync(string bookId, CancellationToken ct = default)
    {
        var all = await repository.GetAllAsync(ct);
        return all.Where(i => i.BookId == bookId).Select(ToDto);
    }

    public async Task<BookInsightDto> CreateAsync(string bookId, CreateBookInsightDto dto, CancellationToken ct = default)
    {
        var entity = new BookInsight
        {
            BookId = bookId,
            ChapterReference = dto.ChapterReference,
            Content = dto.Content,
            CreatedAt = DateTime.UtcNow
        };
        await repository.CreateAsync(entity, ct);
        return ToDto(entity);
    }

    public async Task<bool> DeleteAsync(string id, CancellationToken ct = default)
    {
        var existing = await repository.GetByIdAsync(id, ct);
        if (existing is null) return false;

        await repository.DeleteAsync(id, ct);
        return true;
    }

    private static BookInsightDto ToDto(BookInsight i) =>
        new(i.Id, i.BookId, i.ChapterReference, i.Content, i.CreatedAt);
}
