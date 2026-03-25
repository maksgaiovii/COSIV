using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;
using COSIV.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace COSIV.Tests.Services;

public class SportsAggregatorServiceTests
{
    private static readonly DateTime From = DateTime.UtcNow.Date;
    private static readonly DateTime To   = From.AddDays(14);

    // ── Helpers ───────────────────────────────────────────────────────────────

    private static SportsEventDto Event(string id, string sport, string league, string home, string away) =>
        new(id, sport, league, home, away, DateTime.UtcNow.AddDays(1), "Upcoming");

    private static SportsAggregatorService BuildSut(
        ISportsDataProvider provider,
        User user,
        out Mock<IMongoRepository<User>> repoMock)
    {
        repoMock = new Mock<IMongoRepository<User>>();
        repoMock.Setup(r => r.GetByIdAsync(user.Id, It.IsAny<CancellationToken>()))
                .ReturnsAsync(user);

        return new SportsAggregatorService(provider, repoMock.Object, NullLogger<SportsAggregatorService>.Instance);
    }

    // ── Test 1 ────────────────────────────────────────────────────────────────

    /// <summary>
    /// FavoriteSport=Soccer, FavoriteLeague=EPL, FavoriteTeam=Arsenal.
    /// Arsenal plays in EPL → Rule 2 is overridden by Rule 1 for EPL.
    /// Only Arsenal matches should be returned; other EPL matches suppressed.
    /// </summary>
    [Fact]
    public async Task Given_FavoriteTeam_And_FavoriteLeague_Should_Only_Return_Team_Matches_For_That_League()
    {
        // Arrange
        var eplEvents = new List<SportsEventDto>
        {
            Event("1", "Soccer", "English Premier League", "Arsenal",   "Chelsea"),
            Event("2", "Soccer", "English Premier League", "Liverpool",  "Man City"),
            Event("3", "Soccer", "English Premier League", "Arsenal",   "Tottenham"),
        };

        var providerMock = new Mock<ISportsDataProvider>();
        providerMock
            .Setup(p => p.FetchEventsByLeagueTitleAsync("English Premier League", It.IsAny<DateTime>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(eplEvents);
        // FavoriteSports is empty → FetchEventsBySportGroupAsync never called

        var user = new User
        {
            Id              = "u1",
            FavoriteTeams   = ["Arsenal"],
            FavoriteLeagues = ["English Premier League"],
            FavoriteSports  = []
        };

        var sut = BuildSut(providerMock.Object, user, out _);

        // Act
        var result = await sut.GetFilteredEventsAsync(user, CancellationToken.None);

        // Assert
        Assert.Equal(2, result.Count);
        Assert.All(result, e => Assert.True(
            e.HomeTeam == "Arsenal" || e.AwayTeam == "Arsenal",
            $"Expected Arsenal match but got '{e.HomeTeam}' vs '{e.AwayTeam}'"));

        // Liverpool vs Man City must NOT appear
        Assert.DoesNotContain(result, e => e.Id == "2");
    }

    // ── Test 2 ────────────────────────────────────────────────────────────────

    /// <summary>
    /// FavoriteSport=Soccer only (no leagues, no teams).
    /// Rule 3 fires without override → all Soccer events returned.
    /// </summary>
    [Fact]
    public async Task Given_Only_FavoriteSport_Should_Return_All_Matches_For_Sport()
    {
        // Arrange
        var soccerEvents = new List<SportsEventDto>
        {
            Event("1", "Soccer", "English Premier League", "Arsenal",  "Chelsea"),
            Event("2", "Soccer", "La Liga",                "Barcelona","Real Madrid"),
            Event("3", "Soccer", "Bundesliga",             "Bayern",   "Dortmund"),
        };

        var providerMock = new Mock<ISportsDataProvider>();
        providerMock
            .Setup(p => p.FetchEventsBySportGroupAsync("Soccer", It.IsAny<DateTime>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(soccerEvents);

        var user = new User
        {
            Id              = "u2",
            FavoriteTeams   = [],
            FavoriteLeagues = [],
            FavoriteSports  = ["Soccer"]
        };

        var sut = BuildSut(providerMock.Object, user, out _);

        // Act
        var result = await sut.GetFilteredEventsAsync(user, CancellationToken.None);

        // Assert
        Assert.Equal(3, result.Count);
        Assert.Contains(result, e => e.Id == "1");
        Assert.Contains(result, e => e.Id == "2");
        Assert.Contains(result, e => e.Id == "3");
    }

    // ── Test 3 (bonus): sport-level override by league ────────────────────────

    /// <summary>
    /// FavoriteSport=Soccer, FavoriteLeague=EPL (no teams).
    /// Rule 3 is suppressed because user has a FavoriteLeague within Soccer.
    /// Rule 2 fires: all EPL events included, non-EPL Soccer events excluded.
    /// </summary>
    [Fact]
    public async Task Given_FavoriteSport_And_FavoriteLeague_Should_Return_Only_League_Matches()
    {
        var eplEvents = new List<SportsEventDto>
        {
            Event("1", "Soccer", "English Premier League", "Arsenal",   "Chelsea"),
            Event("2", "Soccer", "English Premier League", "Liverpool", "Man City"),
        };
        var soccerEvents = new List<SportsEventDto>
        {
            Event("1", "Soccer", "English Premier League", "Arsenal",   "Chelsea"),
            Event("2", "Soccer", "English Premier League", "Liverpool", "Man City"),
            Event("3", "Soccer", "La Liga",                "Barcelona", "Real Madrid"),
        };

        var providerMock = new Mock<ISportsDataProvider>();
        providerMock
            .Setup(p => p.FetchEventsByLeagueTitleAsync("English Premier League", It.IsAny<DateTime>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(eplEvents);
        providerMock
            .Setup(p => p.FetchEventsBySportGroupAsync("Soccer", It.IsAny<DateTime>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(soccerEvents);

        var user = new User
        {
            Id              = "u3",
            FavoriteTeams   = [],
            FavoriteLeagues = ["English Premier League"],
            FavoriteSports  = ["Soccer"]
        };

        var sut = BuildSut(providerMock.Object, user, out _);

        var result = await sut.GetFilteredEventsAsync(user, CancellationToken.None);

        // Only EPL matches; La Liga excluded because Sport rule is overridden by League rule
        Assert.Equal(2, result.Count);
        Assert.All(result, e => Assert.Equal("English Premier League", e.League));
    }
}
