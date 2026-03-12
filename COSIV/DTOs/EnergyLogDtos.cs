namespace COSIV.DTOs;

public record CreateEnergyLogRequest(
    int MentalEnergyLevel,
    int PhysicalEnergyLevel,
    string? Notes,
    DateTime Timestamp
);

public record UpdateEnergyLogRequest(
    int MentalEnergyLevel,
    int PhysicalEnergyLevel,
    string? Notes,
    DateTime Timestamp
);

public record EnergyLogResponse(
    string Id,
    int MentalEnergyLevel,
    int PhysicalEnergyLevel,
    string? Notes,
    DateTime Timestamp
);
