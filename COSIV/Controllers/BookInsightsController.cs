using COSIV.DTOs;
using COSIV.Services;
using Microsoft.AspNetCore.Mvc;

namespace COSIV.Controllers;

[ApiController]
[Route("api/v1/books/{bookId}/insights")]
public class BookInsightsController(IBookInsightService insightService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetByBookId(string bookId, CancellationToken ct)
    {
        var insights = await insightService.GetByBookIdAsync(bookId, ct);
        return Ok(insights);
    }

    [HttpPost]
    public async Task<IActionResult> Create(string bookId, CreateBookInsightDto dto, CancellationToken ct)
    {
        var created = await insightService.CreateAsync(bookId, dto, ct);
        return CreatedAtAction(nameof(GetByBookId), new { bookId }, created);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string bookId, string id, CancellationToken ct)
    {
        var deleted = await insightService.DeleteAsync(id, ct);
        return deleted ? NoContent() : NotFound();
    }
}
