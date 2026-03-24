namespace COSIV.DTOs;

public record YouTubeVideoDto(
    string Id,
    string Title,
    string Description,
    string ThumbnailUrl,
    string VideoUrl
);
