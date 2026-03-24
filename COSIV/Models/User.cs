using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace COSIV.Models;

[BsonIgnoreExtraElements]
public class User
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = default!;

    public string Email { get; set; } = default!;
    public string Name { get; set; } = default!;
    public DateTime CreatedAt { get; set; }

    public List<string> FavoriteSports  { get; set; } = ["Soccer", "Futsal"];
    public List<string> FavoriteTeams   { get; set; } = ["Germany", "Cape Verde"];
    public List<string> FavoriteLeagues { get; set; } = ["UEFA Futsal Euro", "FIFA World Cup"];
}
