namespace Clinica.Features.Scheduling.Patients;

internal sealed record PatientSummaryResponse(Guid Id, string FullName, string? AvatarUrl, int Visits, DateTimeOffset LastVisitAt, IReadOnlyList<RecentVisit> Recent);
