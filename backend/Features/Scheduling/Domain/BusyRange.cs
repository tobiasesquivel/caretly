namespace Clinica.Features.Scheduling.Domain;

internal readonly record struct BusyRange(DateTimeOffset Starts, DateTimeOffset Ends);
