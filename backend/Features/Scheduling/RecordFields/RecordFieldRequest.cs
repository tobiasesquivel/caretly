using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.RecordFields;

internal sealed record RecordFieldRequest(string Label, RecordFieldKind Kind, decimal? Min, decimal? Max, string? Unit, bool IsActive = true, int Order = 0, int Version = 0);
