namespace Clinica.Features.Scheduling.Patients;

internal sealed record ClinicalHistoryResponse(HistoryPatient Patient, IReadOnlyList<HistoryEntry> Entries);
