namespace Clinica.Features.Scheduling.Schedules;

internal sealed record WindowInput(int Day, TimeOnly Starts, TimeOnly Ends, Guid SpecialtyId);
