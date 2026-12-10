namespace Clinica.Features.Scheduling.Domain;

internal sealed record TimeOff(Guid Id, DateOnly From, DateOnly To, string? Note);
