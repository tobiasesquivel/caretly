namespace Clinica.Features.Scheduling.Patients;

internal sealed record HistoryPatient(Guid Id, string FullName, string? AvatarUrl, string NationalId, DateOnly BirthDate, string? Insurance, string? InsuranceNumber);
