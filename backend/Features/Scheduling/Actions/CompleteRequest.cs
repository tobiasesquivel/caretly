namespace Clinica.Features.Scheduling.Actions;

internal sealed record CompleteRequest(string Review, RecordInput? Record, int Version);
