namespace Clinica.Features.Scheduling.Domain;

internal sealed record Slot(DateTimeOffset StartsAt, bool Available);
