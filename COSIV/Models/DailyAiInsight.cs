using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace COSIV.Models;

[BsonIgnoreExtraElements]
public class DailyAiInsight
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = default!;

    public string UserId { get; set; } = default!;
    public DateTime Date { get; set; }
    public string StateSignature { get; set; } = default!;
    public string Message { get; set; } = default!;
    public DateTime CreatedAt { get; set; }
}
