using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace COSIV.Models;

[BsonIgnoreExtraElements]
public class Book
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = default!;

    public string UserId { get; set; } = default!;
    public string Title { get; set; } = default!;
    public string Author { get; set; } = default!;
    public BookStatus Status { get; set; }
    public int RequiredEnergyLevel { get; set; }
    public string? CurrentChapter { get; set; }
}
