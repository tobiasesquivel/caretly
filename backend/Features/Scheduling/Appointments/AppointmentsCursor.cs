namespace Clinica.Features.Scheduling.Appointments;

internal sealed record AppointmentsCursor(DateTimeOffset StartsAt, Guid Id);
