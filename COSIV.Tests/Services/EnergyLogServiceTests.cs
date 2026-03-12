using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;
using COSIV.Services;
using Moq;

namespace COSIV.Tests.Services;

public class EnergyLogServiceTests
{
    private readonly Mock<IMongoRepository<EnergyLog>> _mockRepo = new();
    private readonly EnergyLogService _sut;

    public EnergyLogServiceTests() => _sut = new(_mockRepo.Object);

    private static EnergyLog MakeLog(string id = "abc123", int mental = 7, int physical = 6, string? notes = "note") =>
        new() { Id = id, MentalEnergyLevel = mental, PhysicalEnergyLevel = physical, Notes = notes, Timestamp = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc) };

    [Fact]
    public async Task GetAllAsync_ReturnsMappedResponses()
    {
        var logs = new List<EnergyLog> { MakeLog("id1", 5, 4), MakeLog("id2", 8, 7) };
        _mockRepo.Setup(r => r.GetAllAsync(default)).ReturnsAsync(logs);

        var result = (await _sut.GetAllAsync()).ToList();

        Assert.Equal(2, result.Count);
        Assert.Equal("id1", result[0].Id);
        Assert.Equal(5, result[0].MentalEnergyLevel);
        Assert.Equal(4, result[0].PhysicalEnergyLevel);
        Assert.Equal("id2", result[1].Id);
        Assert.Equal(8, result[1].MentalEnergyLevel);
        _mockRepo.Verify(r => r.GetAllAsync(default), Times.Once);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsMappedResponse_WhenFound()
    {
        var log = MakeLog();
        _mockRepo.Setup(r => r.GetByIdAsync("abc123", default)).ReturnsAsync(log);

        var result = await _sut.GetByIdAsync("abc123");

        Assert.NotNull(result);
        Assert.Equal("abc123", result.Id);
        Assert.Equal(7, result.MentalEnergyLevel);
        Assert.Equal(6, result.PhysicalEnergyLevel);
        Assert.Equal("note", result.Notes);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNull_WhenNotFound()
    {
        _mockRepo.Setup(r => r.GetByIdAsync("missing", default)).ReturnsAsync((EnergyLog?)null);

        var result = await _sut.GetByIdAsync("missing");

        Assert.Null(result);
    }

    [Fact]
    public async Task CreateAsync_CreatesEntityAndReturnsMappedResponse()
    {
        var request = new CreateEnergyLogRequest(
            MentalEnergyLevel: 6,
            PhysicalEnergyLevel: 5,
            Notes: "morning",
            Timestamp: new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc));

        _mockRepo.Setup(r => r.CreateAsync(It.IsAny<EnergyLog>(), default)).Returns(Task.CompletedTask);

        var result = await _sut.CreateAsync(request);

        Assert.Equal(6, result.MentalEnergyLevel);
        Assert.Equal(5, result.PhysicalEnergyLevel);
        Assert.Equal("morning", result.Notes);
        _mockRepo.Verify(r => r.CreateAsync(
            It.Is<EnergyLog>(e => e.MentalEnergyLevel == 6 && e.PhysicalEnergyLevel == 5 && e.Notes == "morning"),
            default), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_ReturnsTrue_AndCallsUpdate_WhenFound()
    {
        var existing = MakeLog();
        var request = new UpdateEnergyLogRequest(9, 8, "updated", new DateTime(2024, 6, 1, 0, 0, 0, DateTimeKind.Utc));
        _mockRepo.Setup(r => r.GetByIdAsync("abc123", default)).ReturnsAsync(existing);
        _mockRepo.Setup(r => r.UpdateAsync("abc123", existing, default)).Returns(Task.CompletedTask);

        var result = await _sut.UpdateAsync("abc123", request);

        Assert.True(result);
        Assert.Equal(9, existing.MentalEnergyLevel);
        Assert.Equal(8, existing.PhysicalEnergyLevel);
        Assert.Equal("updated", existing.Notes);
        _mockRepo.Verify(r => r.UpdateAsync("abc123", existing, default), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_ReturnsFalse_WhenNotFound()
    {
        _mockRepo.Setup(r => r.GetByIdAsync("missing", default)).ReturnsAsync((EnergyLog?)null);

        var result = await _sut.UpdateAsync("missing", new UpdateEnergyLogRequest(1, 1, null, DateTime.UtcNow));

        Assert.False(result);
        _mockRepo.Verify(r => r.UpdateAsync(It.IsAny<string>(), It.IsAny<EnergyLog>(), default), Times.Never);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsTrue_AndCallsDelete_WhenFound()
    {
        var existing = MakeLog();
        _mockRepo.Setup(r => r.GetByIdAsync("abc123", default)).ReturnsAsync(existing);
        _mockRepo.Setup(r => r.DeleteAsync("abc123", default)).Returns(Task.CompletedTask);

        var result = await _sut.DeleteAsync("abc123");

        Assert.True(result);
        _mockRepo.Verify(r => r.DeleteAsync("abc123", default), Times.Once);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsFalse_WhenNotFound()
    {
        _mockRepo.Setup(r => r.GetByIdAsync("missing", default)).ReturnsAsync((EnergyLog?)null);

        var result = await _sut.DeleteAsync("missing");

        Assert.False(result);
        _mockRepo.Verify(r => r.DeleteAsync(It.IsAny<string>(), default), Times.Never);
    }

    [Fact]
    public async Task GetTrendsAsync_GroupsByDateAndAveragesCorrectly()
    {
        var today = DateTime.UtcNow.Date;
        var yesterday = today.AddDays(-1);

        var logs = new List<EnergyLog>
        {
            new() { Id = "1", MentalEnergyLevel = 8, PhysicalEnergyLevel = 6, Timestamp = today.AddHours(8) },
            new() { Id = "2", MentalEnergyLevel = 6, PhysicalEnergyLevel = 4, Timestamp = today.AddHours(20) },
            new() { Id = "3", MentalEnergyLevel = 5, PhysicalEnergyLevel = 9, Timestamp = yesterday.AddHours(10) },
        };
        _mockRepo.Setup(r => r.GetAllAsync(default)).ReturnsAsync(logs);

        var result = (await _sut.GetTrendsAsync(days: 7)).ToList();

        Assert.Equal(2, result.Count);

        var yesterdayTrend = result[0];
        Assert.Equal(yesterday.ToString("yyyy-MM-dd"), yesterdayTrend.Date);
        Assert.Equal(5.0, yesterdayTrend.AverageMentalEnergy);
        Assert.Equal(9.0, yesterdayTrend.AveragePhysicalEnergy);

        var todayTrend = result[1];
        Assert.Equal(today.ToString("yyyy-MM-dd"), todayTrend.Date);
        Assert.Equal(7.0, todayTrend.AverageMentalEnergy);   // (8+6)/2
        Assert.Equal(5.0, todayTrend.AveragePhysicalEnergy); // (6+4)/2
    }

    [Fact]
    public async Task GetTrendsAsync_ExcludesLogsOlderThanDays()
    {
        var logs = new List<EnergyLog>
        {
            new() { Id = "1", MentalEnergyLevel = 7, PhysicalEnergyLevel = 6, Timestamp = DateTime.UtcNow.AddDays(-3) },
            new() { Id = "2", MentalEnergyLevel = 5, PhysicalEnergyLevel = 4, Timestamp = DateTime.UtcNow.AddDays(-10) },
        };
        _mockRepo.Setup(r => r.GetAllAsync(default)).ReturnsAsync(logs);

        var result = (await _sut.GetTrendsAsync(days: 7)).ToList();

        Assert.Single(result);
        Assert.Equal(7.0, result[0].AverageMentalEnergy);
    }
}
