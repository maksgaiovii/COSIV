using MongoDB.Driver;

namespace COSIV.Repositories;

public class MongoRepository<T>(IMongoDatabase database) : IMongoRepository<T> where T : class
{
    private readonly IMongoCollection<T> collection = 
        database.GetCollection<T>(typeof(T).Name.ToLower() + "s");

    public async Task<IEnumerable<T>> GetAllAsync(CancellationToken ct = default) =>
        await collection.Find(_ => true).ToListAsync(ct);

    public async Task<T?> GetByIdAsync(string id, CancellationToken ct = default)
    {
        var filter = Builders<T>.Filter.Eq("Id", id);
        return await collection.Find(filter).FirstOrDefaultAsync(ct);
    }

    public async Task CreateAsync(T entity, CancellationToken ct = default) =>
        await collection.InsertOneAsync(entity, cancellationToken: ct);

    public async Task UpdateAsync(string id, T entity, CancellationToken ct = default)
    {
        var filter = Builders<T>.Filter.Eq("Id", id);
        await collection.ReplaceOneAsync(filter, entity, cancellationToken: ct);
    }

    public async Task DeleteAsync(string id, CancellationToken ct = default)
    {
        var filter = Builders<T>.Filter.Eq("Id", id);
        await collection.DeleteOneAsync(filter, ct);
    }
}