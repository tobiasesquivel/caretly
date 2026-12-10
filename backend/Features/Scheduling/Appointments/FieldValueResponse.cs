using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Appointments;

internal sealed record FieldValueResponse(Guid FieldId, string Label, RecordFieldKind Kind, string? Unit, object? Value);
