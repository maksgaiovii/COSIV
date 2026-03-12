using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace COSIV.Models;

public class BookTarget
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = default!;

    public string Title { get; set; } = default!;
    public string Author { get; set; } = default!;
    public string? GoodreadsUrl { get; set; }
    public string Status { get; set; } = default!;
}