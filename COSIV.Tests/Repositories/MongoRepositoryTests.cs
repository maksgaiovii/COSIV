using COSIV.Models;
using COSIV.Repositories;
using MongoDB.Driver;
using Moq;

namespace COSIV.Tests.Repositories;

public class MongoRepositoryTests
{
    private readonly Mock<IMongoDatabase> _mockDatabase = new();
    private readonly Mock<IMongoCollection<EnergyLog>> _mockCollection = new();
    private readonly Mock<IAsyncCursor<EnergyLog>> _mockCursor = new();
    private readonly MongoRepository<EnergyLog> _sut;

    public MongoRepositoryTests()
    {
        // Вчимо замоковану базу повертати нашу замоковану колекцію
        _mockDatabase
            .Setup(db => db.GetCollection<EnergyLog>(It.IsAny<string>(), It.IsAny<MongoCollectionSettings>()))
            .Returns(_mockCollection.Object);

        _sut = new MongoRepository<EnergyLog>(_mockDatabase.Object);
    }

    private void SetupFindAsync(List<EnergyLog> data)
    {
        _mockCursor.Setup(c => c.Current).Returns(data);
        _mockCursor.SetupSequence(c => c.MoveNextAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(true)
            .ReturnsAsync(false);

        _mockCollection
            .Setup(c => c.FindAsync(
                It.IsAny<FilterDefinition<EnergyLog>>(),
                It.IsAny<FindOptions<EnergyLog, EnergyLog>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_mockCursor.Object);
    }

    [Fact]
    public async Task GetAllAsync_ReturnsAllDocuments()
    {
        var data = new List<EnergyLog> { new() { Id = "abc123", MentalEnergyLevel = 7, PhysicalEnergyLevel = 6, Timestamp = DateTime.UtcNow } };
        SetupFindAsync(data);

        var result = await _sut.GetAllAsync();

        Assert.Single(result);
        Assert.Equal(7, result.First().MentalEnergyLevel);
        _mockCollection.Verify(c => c.FindAsync(
            It.IsAny<FilterDefinition<EnergyLog>>(),
            It.IsAny<FindOptions<EnergyLog, EnergyLog>>(),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsDocument_WhenFound()
    {
        var expected = new EnergyLog { Id = "abc123", MentalEnergyLevel = 5, PhysicalEnergyLevel = 4, Timestamp = DateTime.UtcNow };
        SetupFindAsync([expected]);

        var result = await _sut.GetByIdAsync("abc123");

        Assert.NotNull(result);
        Assert.Equal("abc123", result.Id);
        Assert.Equal(5, result.MentalEnergyLevel);
        _mockCollection.Verify(c => c.FindAsync(
            It.IsAny<FilterDefinition<EnergyLog>>(),
            It.IsAny<FindOptions<EnergyLog, EnergyLog>>(),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNull_WhenNotFound()
    {
        SetupFindAsync([]);

        var result = await _sut.GetByIdAsync("notexist");

        Assert.Null(result);
    }

    [Fact]
    public async Task CreateAsync_CallsInsertOneAsync()
    {
        var entity = new EnergyLog { MentalEnergyLevel = 8, PhysicalEnergyLevel = 7, Timestamp = DateTime.UtcNow };
        _mockCollection
            .Setup(c => c.InsertOneAsync(entity, It.IsAny<InsertOneOptions?>(), It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        await _sut.CreateAsync(entity);

        _mockCollection.Verify(
            c => c.InsertOneAsync(entity, It.IsAny<InsertOneOptions?>(), It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_CallsReplaceOneAsync()
    {
        var entity = new EnergyLog { Id = "abc123", MentalEnergyLevel = 6, PhysicalEnergyLevel = 5, Timestamp = DateTime.UtcNow };
        _mockCollection
            .Setup(c => c.ReplaceOneAsync(
                It.IsAny<FilterDefinition<EnergyLog>>(),
                entity,
                It.IsAny<ReplaceOptions?>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ReplaceOneResult.Acknowledged(1, 1, null));

        await _sut.UpdateAsync("abc123", entity);

        _mockCollection.Verify(c => c.ReplaceOneAsync(
            It.IsAny<FilterDefinition<EnergyLog>>(),
            entity,
            It.IsAny<ReplaceOptions?>(),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task DeleteAsync_CallsDeleteOneAsync()
    {
        _mockCollection
            .Setup(c => c.DeleteOneAsync(
                It.IsAny<FilterDefinition<EnergyLog>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new DeleteResult.Acknowledged(1));

        await _sut.DeleteAsync("abc123");

        _mockCollection.Verify(c => c.DeleteOneAsync(
            It.IsAny<FilterDefinition<EnergyLog>>(),
            It.IsAny<CancellationToken>()), Times.Once);
    }
}