namespace Clinica.Features.Scheduling.Patients;

internal sealed record RecentVisit(Guid AppointmentId, DateTimeOffset StartsAt, string SpecialtyName);
