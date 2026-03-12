using COSIV.DTOs;

namespace COSIV.Services;

public interface IBookService
{
    Task<IEnumerable<BookDto>> GetAllAsync(CancellationToken ct = default);
    Task<BookDto?> GetByIdAsync(string id, CancellationToken ct = default);
    Task<BookDto> CreateAsync(CreateBookDto dto, CancellationToken ct = default);
    Task<bool> UpdateAsync(string id, UpdateBookDto dto, CancellationToken ct = default);
    Task<bool> DeleteAsync(string id, CancellationToken ct = default);
}
