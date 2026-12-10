namespace Clinica.Features.Scheduling.Domain;

internal sealed record AvailabilityWindow(Guid Id, int Day, TimeOnly Starts, TimeOnly Ends, Guid SpecialtyId);
