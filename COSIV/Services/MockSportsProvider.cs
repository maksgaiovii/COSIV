using COSIV.DTOs;

namespace COSIV.Services;

/// <summary>
/// Deterministic mock provider — used as a fallback when TheSportsDB returns no data
/// or to unblock local development without network calls.
/// </summary>
public class MockSportsProvider : ISportsDataProvider
{
    private static readonly (string Home, string Away, string League, string Sport)[] Fixtures =
    [
        ("Germany",       "France",        "UEFA Nations League",  "Soccer"),
        ("Cape Verde",    "Senegal",        "Africa Cup of Nations","Soccer"),
        ("Brazil",        "Argentina",     "FIFA World Cup",       "Soccer"),
        ("Spain",         "Portugal",      "UEFA Euro",            "Soccer"),
        ("Barcelona",     "Real Madrid",   "La Liga",              "Soccer"),
        ("Man City",      "Arsenal",       "Premier League",       "Soccer"),
        ("Sporting CP",   "Benfica",       "Primeira Liga",        "Soccer"),
        ("Germany",       "Spain",         "UEFA Futsal Euro",     "Futsal"),
        ("Cape Verde",    "Brazil",        "FIFA Futsal World Cup","Futsal"),
        ("Russia",        "Portugal",      "UEFA Futsal Euro",     "Futsal"),
        ("Argentina",     "Colombia",      "FIFA Futsal World Cup","Futsal"),
    ];

    public Task<List<SportsEventDto>> FetchUpcomingEventsAsync(
        string sport, DateTime from, DateTime to, CancellationToken ct = default)
    {
        var sportFixtures = Fixtures
            .Where(f => f.Sport.Equals(sport, StringComparison.OrdinalIgnoreCase))
            .ToList();

        var results = new List<SportsEventDto>();
        var days    = (int)(to.Date - from.Date).TotalDays + 1;

        for (int i = 0; i < sportFixtures.Count; i++)
        {
            var f       = sportFixtures[i];
            var matchDay = from.Date.AddDays(i % days);
            var matchTime = matchDay.AddHours(15 + (i % 3) * 2); // 15:00 / 17:00 / 19:00

            results.Add(new SportsEventDto(
                Id:        $"mock-{sport.ToLower()}-{i}",
                Sport:     f.Sport,
                League:    f.League,
                HomeTeam:  f.Home,
                AwayTeam:  f.Away,
                MatchDate: matchTime,
                Status:    matchTime < DateTime.UtcNow ? "Finished" : "Upcoming"
            ));
        }

        return Task.FromResult(results);
    }
}
