using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace COSIV.Models;

[BsonIgnoreExtraElements]
public class IntegrationTokens
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = default!;

    public string UserId { get; set; } = default!;
    public string Provider { get; set; } = default!;
    public string AccessToken { get; set; } = default!;
    public string RefreshToken { get; set; } = default!;
    public DateTime ExpiresAt { get; set; }
}
