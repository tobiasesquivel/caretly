using System.Text.Json;

namespace Clinica.Features.Scheduling.Actions;

internal sealed record FieldInput(Guid FieldId, JsonElement Value);
