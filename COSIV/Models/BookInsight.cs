using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace COSIV.Models;

[BsonIgnoreExtraElements]
public class BookInsight
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = default!;

    public string UserId { get; set; } = default!;

    [BsonRepresentation(BsonType.ObjectId)]
    public string BookId { get; set; } = default!;

    public string ChapterReference { get; set; } = default!;
    public string Content { get; set; } = default!;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
