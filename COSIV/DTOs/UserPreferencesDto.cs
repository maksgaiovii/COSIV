namespace COSIV.DTOs;

public record UserPreferencesDto(
    List<string> FavoriteSports,
    List<string> FavoriteTeams,
    List<string> FavoriteLeagues
);
