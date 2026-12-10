namespace Clinica.Features.Scheduling.Domain;

internal sealed record Cancellation(string Reason, Role By, DateTimeOffset At);
