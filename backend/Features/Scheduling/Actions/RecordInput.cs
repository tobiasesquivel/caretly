using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Actions;

internal sealed record RecordInput(
    decimal HeightCm,
    decimal WeightKg,
    decimal TemperatureC,
    string BloodPressure,
    IReadOnlyList<RecordExtra>? Extras,
    IReadOnlyList<FieldInput>? Fields);
