using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace COSIV.Models;

[BsonIgnoreExtraElements]
public class PlanItem
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = default!;

    public string UserId    { get; set; } = default!;
    public string Title     { get; set; } = default!;
    public string Type      { get; set; } = default!; // "Note" | "TodoList"
    public string? Content  { get; set; }
    public List<PlanChecklistItem>? Checklist { get; set; }
    public string? Color    { get; set; }
    public bool   IsPinned  { get; set; }
    public int    RequiredEnergyLevel { get; set; } = 5;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class PlanChecklistItem
{
    public string Text { get; set; } = default!;
    public bool   Done { get; set; }
}
