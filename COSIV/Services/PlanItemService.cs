using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;

namespace COSIV.Services;

public class PlanItemService(IMongoRepository<PlanItem> repository) : IPlanItemService
{
    public async Task<IEnumerable<PlanItemDto>> GetAllAsync(CancellationToken ct = default)
    {
        var items = await repository.GetAllAsync(ct);
        return items.Select(ToDto);
    }

    public async Task<PlanItemDto?> GetByIdAsync(string id, CancellationToken ct = default)
    {
        var item = await repository.GetByIdAsync(id, ct);
        return item is null ? null : ToDto(item);
    }

    public async Task<PlanItemDto> CreateAsync(CreatePlanItemDto dto, CancellationToken ct = default)
    {
        var entity = new PlanItem
        {
            Title                = dto.Title,
            Type                 = dto.Type,
            Content              = dto.Content,
            Checklist            = dto.Checklist?.Select(c => new PlanChecklistItem { Text = c.Text, Done = c.Done }).ToList(),
            Color                = dto.Color,
            IsPinned             = dto.IsPinned,
            RequiredEnergyLevel  = dto.RequiredEnergyLevel,
            CreatedAt            = DateTime.UtcNow,
            UpdatedAt            = DateTime.UtcNow
        };
        await repository.CreateAsync(entity, ct);
        return ToDto(entity);
    }

    public async Task<PlanItemDto?> UpdateAsync(string id, UpdatePlanItemDto dto, CancellationToken ct = default)
    {
        var existing = await repository.GetByIdAsync(id, ct);
        if (existing is null) return null;

        existing.Title               = dto.Title;
        existing.Type                = dto.Type;
        existing.Content             = dto.Content;
        existing.Checklist           = dto.Checklist?.Select(c => new PlanChecklistItem { Text = c.Text, Done = c.Done }).ToList();
        existing.Color               = dto.Color;
        existing.IsPinned            = dto.IsPinned;
        existing.RequiredEnergyLevel = dto.RequiredEnergyLevel;
        existing.UpdatedAt           = DateTime.UtcNow;

        await repository.UpdateAsync(id, existing, ct);
        return ToDto(existing);
    }

    public async Task<bool> DeleteAsync(string id, CancellationToken ct = default)
    {
        var existing = await repository.GetByIdAsync(id, ct);
        if (existing is null) return false;
        await repository.DeleteAsync(id, ct);
        return true;
    }

    private static PlanItemDto ToDto(PlanItem p) => new(
        p.Id, p.Title, p.Type, p.Content,
        p.Checklist?.Select(c => new ChecklistItemDto(c.Text, c.Done)).ToList(),
        p.Color, p.IsPinned, p.RequiredEnergyLevel, p.CreatedAt, p.UpdatedAt
    );
}
