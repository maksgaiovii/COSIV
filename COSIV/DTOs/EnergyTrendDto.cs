namespace COSIV.DTOs;

public record EnergyTrendDto(
    string Date,
    double AverageMentalEnergy,
    double AveragePhysicalEnergy
);
