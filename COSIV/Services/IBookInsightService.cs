using COSIV.DTOs;

namespace COSIV.Services;

public interface IBookInsightService
{
    Task<IEnumerable<BookInsightDto>> GetByBookIdAsync(string bookId, CancellationToken ct = default);
    Task<BookInsightDto> CreateAsync(string bookId, CreateBookInsightDto dto, CancellationToken ct = default);
    Task<bool> DeleteAsync(string id, CancellationToken ct = default);
}
