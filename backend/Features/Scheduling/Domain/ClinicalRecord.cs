namespace Clinica.Features.Scheduling.Domain;

internal sealed record ClinicalRecord(IReadOnlyList<RecordFieldValue> Fields)
{
    public string SearchableText() => string.Join(' ', Fields.Select(f => $"{f.Label} {f.Value}"));
}
