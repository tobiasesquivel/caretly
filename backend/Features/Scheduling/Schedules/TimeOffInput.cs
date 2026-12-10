namespace Clinica.Features.Scheduling.Schedules;

internal sealed record TimeOffInput(DateOnly From, DateOnly To, string? Note);
