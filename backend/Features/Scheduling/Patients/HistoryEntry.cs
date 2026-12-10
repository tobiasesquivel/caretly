using Clinica.Features.Scheduling.Appointments;

namespace Clinica.Features.Scheduling.Patients;

internal sealed record HistoryEntry(Guid AppointmentId, DateTimeOffset StartsAt, SpecialtyRef Specialty, PersonRef Specialist, string? Review, RecordResponse? Record);
