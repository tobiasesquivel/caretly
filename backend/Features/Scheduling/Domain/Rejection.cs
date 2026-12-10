namespace Clinica.Features.Scheduling.Domain;

internal sealed record Rejection(string Reason, DateTimeOffset At);
