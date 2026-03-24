using COSIV.DTOs;

namespace COSIV.Services;

public interface IPlanItemService
{
    Task<IEnumerable<PlanItemDto>> GetAllAsync(CancellationToken ct = default);
    Task<PlanItemDto?> GetByIdAsync(string id, CancellationToken ct = default);
    Task<PlanItemDto> CreateAsync(CreatePlanItemDto dto, CancellationToken ct = default);
    Task<PlanItemDto?> UpdateAsync(string id, UpdatePlanItemDto dto, CancellationToken ct = default);
    Task<bool> DeleteAsync(string id, CancellationToken ct = default);
}
