using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;
using COSIV.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace COSIV.Tests.Services;

public class BookServiceTests
{
    private readonly Mock<IMongoRepository<Book>> _mockRepo      = new();
    private readonly Mock<IGroqApiClient>         _mockGroq      = new();
    private readonly BookService                  _sut;

    public BookServiceTests() =>
        _sut = new(_mockRepo.Object, _mockGroq.Object, NullLogger<BookService>.Instance);

    private static Book MakeBook(string id = "book1") =>
        new() { Id = id, Title = "Clean Code", Author = "Robert Martin", Status = BookStatus.WantToRead, RequiredEnergyLevel = 6, CurrentChapter = "Chapter 1" };

    [Fact]
    public async Task GetAllAsync_ReturnsMappedDtos()
    {
        _mockRepo.Setup(r => r.GetAllAsync(default)).ReturnsAsync([MakeBook("b1"), MakeBook("b2")]);

        var result = (await _sut.GetAllAsync()).ToList();

        Assert.Equal(2, result.Count);
        Assert.Equal("b1", result[0].Id);
        Assert.Equal("Clean Code", result[0].Title);
        _mockRepo.Verify(r => r.GetAllAsync(default), Times.Once);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsDto_WhenFound()
    {
        _mockRepo.Setup(r => r.GetByIdAsync("book1", default)).ReturnsAsync(MakeBook());

        var result = await _sut.GetByIdAsync("book1");

        Assert.NotNull(result);
        Assert.Equal("book1", result.Id);
        Assert.Equal("Robert Martin", result.Author);
        Assert.Equal(BookStatus.WantToRead, result.Status);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNull_WhenNotFound()
    {
        _mockRepo.Setup(r => r.GetByIdAsync("missing", default)).ReturnsAsync((Book?)null);

        var result = await _sut.GetByIdAsync("missing");

        Assert.Null(result);
    }

    [Fact]
    public async Task CreateAsync_UsesAiComplexity_AndReturnsDto()
    {
        var dto = new CreateBookDto("Domain-Driven Design", "Evans", BookStatus.Reading);
        _mockGroq.Setup(g => g.EstimateBookComplexityAsync("Domain-Driven Design", "Evans", default))
                 .ReturnsAsync(8);
        _mockRepo.Setup(r => r.CreateAsync(It.IsAny<Book>(), default)).Returns(Task.CompletedTask);

        var result = await _sut.CreateAsync(dto);

        Assert.Equal("Domain-Driven Design", result.Title);
        Assert.Equal(BookStatus.Reading, result.Status);
        Assert.Equal(8, result.RequiredEnergyLevel);
        _mockRepo.Verify(r => r.CreateAsync(
            It.Is<Book>(b => b.Title == "Domain-Driven Design" && b.RequiredEnergyLevel == 8),
            default), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_ReturnsTrue_AndUpdates_WhenFound()
    {
        var existing = MakeBook();
        var dto      = new UpdateBookDto("Clean Code 2nd Ed", "Robert Martin", BookStatus.Finished, 5, "Chapter 12");
        _mockRepo.Setup(r => r.GetByIdAsync("book1", default)).ReturnsAsync(existing);
        _mockRepo.Setup(r => r.UpdateAsync("book1", existing, default)).Returns(Task.CompletedTask);

        var result = await _sut.UpdateAsync("book1", dto);

        Assert.True(result);
        Assert.Equal("Clean Code 2nd Ed", existing.Title);
        Assert.Equal(BookStatus.Finished, existing.Status);
        Assert.Equal(5, existing.RequiredEnergyLevel);
        Assert.Equal("Chapter 12", existing.CurrentChapter);
        _mockRepo.Verify(r => r.UpdateAsync("book1", existing, default), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_ReturnsFalse_WhenNotFound()
    {
        _mockRepo.Setup(r => r.GetByIdAsync("missing", default)).ReturnsAsync((Book?)null);

        var result = await _sut.UpdateAsync("missing", new UpdateBookDto("X", "Y", BookStatus.WantToRead, 1, null));

        Assert.False(result);
        _mockRepo.Verify(r => r.UpdateAsync(It.IsAny<string>(), It.IsAny<Book>(), default), Times.Never);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsTrue_AndDeletes_WhenFound()
    {
        _mockRepo.Setup(r => r.GetByIdAsync("book1", default)).ReturnsAsync(MakeBook());
        _mockRepo.Setup(r => r.DeleteAsync("book1", default)).Returns(Task.CompletedTask);

        var result = await _sut.DeleteAsync("book1");

        Assert.True(result);
        _mockRepo.Verify(r => r.DeleteAsync("book1", default), Times.Once);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsFalse_WhenNotFound()
    {
        _mockRepo.Setup(r => r.GetByIdAsync("missing", default)).ReturnsAsync((Book?)null);

        var result = await _sut.DeleteAsync("missing");

        Assert.False(result);
        _mockRepo.Verify(r => r.DeleteAsync(It.IsAny<string>(), default), Times.Never);
    }
}
