using COSIV.DTOs;

namespace COSIV.Services;

public interface IEnergyLogService
{
    Task<IEnumerable<EnergyLogResponse>> GetAllAsync(CancellationToken ct = default);
    Task<EnergyLogResponse?> GetByIdAsync(string id, CancellationToken ct = default);
    Task<EnergyLogResponse> CreateAsync(CreateEnergyLogRequest request, CancellationToken ct = default);
    Task<bool> UpdateAsync(string id, UpdateEnergyLogRequest request, CancellationToken ct = default);
    Task<bool> DeleteAsync(string id, CancellationToken ct = default);
    Task<IEnumerable<EnergyTrendDto>> GetTrendsAsync(int days = 7, CancellationToken ct = default);
}
