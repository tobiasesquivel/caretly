namespace Clinica.Features.Scheduling.Patients;

internal sealed record PatientsCursor(DateTimeOffset LastVisitAt, Guid Id);
