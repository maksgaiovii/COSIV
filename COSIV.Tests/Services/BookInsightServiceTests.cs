using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;
using COSIV.Services;
using Moq;

namespace COSIV.Tests.Services;

public class BookInsightServiceTests
{
    private readonly Mock<IMongoRepository<BookInsight>> _mockRepo = new();
    private readonly BookInsightService _sut;

    public BookInsightServiceTests() => _sut = new(_mockRepo.Object);

    private static BookInsight MakeInsight(string id = "ins1", string bookId = "book1") =>
        new()
        {
            Id = id,
            BookId = bookId,
            ChapterReference = "Chapter 3",
            Content = "Key insight here.",
            CreatedAt = new DateTime(2024, 6, 1, 0, 0, 0, DateTimeKind.Utc)
        };

    [Fact]
    public async Task GetByBookIdAsync_ReturnsOnlyMatchingInsights()
    {
        var insights = new List<BookInsight>
        {
            MakeInsight("ins1", "book1"),
            MakeInsight("ins2", "book2"),
            MakeInsight("ins3", "book1")
        };
        _mockRepo.Setup(r => r.GetAllAsync(default)).ReturnsAsync(insights);

        var result = (await _sut.GetByBookIdAsync("book1")).ToList();

        Assert.Equal(2, result.Count);
        Assert.All(result, i => Assert.Equal("book1", i.BookId));
    }

    [Fact]
    public async Task GetByBookIdAsync_ReturnsEmpty_WhenNoneMatch()
    {
        _mockRepo.Setup(r => r.GetAllAsync(default)).ReturnsAsync([MakeInsight("ins1", "book2")]);

        var result = (await _sut.GetByBookIdAsync("book1")).ToList();

        Assert.Empty(result);
    }

    [Fact]
    public async Task CreateAsync_CreatesEntityWithCorrectBookId()
    {
        var dto = new CreateBookInsightDto("Chapter 5", "Very important note.");
        _mockRepo.Setup(r => r.CreateAsync(It.IsAny<BookInsight>(), default)).Returns(Task.CompletedTask);

        var result = await _sut.CreateAsync("book1", dto);

        Assert.Equal("book1", result.BookId);
        Assert.Equal("Chapter 5", result.ChapterReference);
        Assert.Equal("Very important note.", result.Content);
        _mockRepo.Verify(r => r.CreateAsync(
            It.Is<BookInsight>(i => i.BookId == "book1" && i.ChapterReference == "Chapter 5"),
            default), Times.Once);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsTrue_AndDeletes_WhenFound()
    {
        _mockRepo.Setup(r => r.GetByIdAsync("ins1", default)).ReturnsAsync(MakeInsight());
        _mockRepo.Setup(r => r.DeleteAsync("ins1", default)).Returns(Task.CompletedTask);

        var result = await _sut.DeleteAsync("ins1");

        Assert.True(result);
        _mockRepo.Verify(r => r.DeleteAsync("ins1", default), Times.Once);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsFalse_WhenNotFound()
    {
        _mockRepo.Setup(r => r.GetByIdAsync("missing", default)).ReturnsAsync((BookInsight?)null);

        var result = await _sut.DeleteAsync("missing");

        Assert.False(result);
        _mockRepo.Verify(r => r.DeleteAsync(It.IsAny<string>(), default), Times.Never);
    }
}
