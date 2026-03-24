using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace COSIV.Models;

public class EnergyLog
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = default!;

    public string UserId { get; set; } = default!;
    public int MentalEnergyLevel { get; set; }
    public int PhysicalEnergyLevel { get; set; }
    public string? Notes { get; set; }
    public DateTime Timestamp { get; set; }
}