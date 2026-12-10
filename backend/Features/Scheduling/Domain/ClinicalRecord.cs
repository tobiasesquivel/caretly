namespace Clinica.Features.Scheduling.Domain;

internal sealed record ClinicalRecord(
    decimal HeightCm,
    decimal WeightKg,
    decimal TemperatureC,
    string BloodPressure,
    IReadOnlyList<RecordExtra> Extras,
    IReadOnlyList<RecordFieldValue> Fields)
{
    public string SearchableText() =>
        string.Join(' ', Extras.Select(e => $"{e.Key} {e.Value}").Concat(Fields.Select(f => $"{f.Label} {f.Value}")).Append(BloodPressure));
}
