using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class EnergyLogService(IMongoRepository<EnergyLog> repository) : IEnergyLogService
{
    public async Task<IEnumerable<EnergyLogResponse>> GetAllAsync(CancellationToken ct = default)
    {
        var logs = await repository.GetAllAsync(ct);
        return logs.Select(ToResponse);
    }

    public async Task<EnergyLogResponse?> GetByIdAsync(string id, CancellationToken ct = default)
    {
        var log = await repository.GetByIdAsync(id, ct);
        return log is null ? null : ToResponse(log);
    }

    public async Task<EnergyLogResponse> CreateAsync(CreateEnergyLogRequest request, CancellationToken ct = default)
    {
        var entity = new EnergyLog
        {
            MentalEnergyLevel = request.MentalEnergyLevel,
            PhysicalEnergyLevel = request.PhysicalEnergyLevel,
            Notes = request.Notes,
            Timestamp = request.Timestamp
        };
        await repository.CreateAsync(entity, ct);
        return ToResponse(entity);
    }

    public async Task<bool> UpdateAsync(string id, UpdateEnergyLogRequest request, CancellationToken ct = default)
    {
        var existing = await repository.GetByIdAsync(id, ct);
        if (existing is null) return false;

        existing.MentalEnergyLevel = request.MentalEnergyLevel;
        existing.PhysicalEnergyLevel = request.PhysicalEnergyLevel;
        existing.Notes = request.Notes;
        existing.Timestamp = request.Timestamp;

        await repository.UpdateAsync(id, existing, ct);
        return true;
    }

    public async Task<bool> DeleteAsync(string id, CancellationToken ct = default)
    {
        var existing = await repository.GetByIdAsync(id, ct);
        if (existing is null) return false;

        await repository.DeleteAsync(id, ct);
        return true;
    }

    public async Task<IEnumerable<EnergyTrendDto>> GetTrendsAsync(int days = 7, CancellationToken ct = default)
    {
        var cutoff = DateTime.UtcNow.AddDays(-days);
        var logs = await repository.GetAllAsync(ct);
        return logs
            .Where(l => l.Timestamp >= cutoff)
            .GroupBy(l => l.Timestamp.Date)
            .OrderBy(g => g.Key)
            .Select(g => new EnergyTrendDto(
                g.Key.ToString("yyyy-MM-dd"),
                g.Average(l => l.MentalEnergyLevel),
                g.Average(l => l.PhysicalEnergyLevel)
            ));
    }

    private static EnergyLogResponse ToResponse(EnergyLog log) =>
        new(log.Id, log.MentalEnergyLevel, log.PhysicalEnergyLevel, log.Notes, log.Timestamp);
}
