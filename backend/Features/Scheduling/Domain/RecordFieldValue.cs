namespace Clinica.Features.Scheduling.Domain;

internal sealed record RecordFieldValue(Guid FieldId, string Label, RecordFieldKind Kind, string? Unit, string Value);
