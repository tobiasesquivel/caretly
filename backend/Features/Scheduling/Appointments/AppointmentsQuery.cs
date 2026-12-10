namespace Clinica.Features.Scheduling.Appointments;

internal sealed record AppointmentsQuery(
    string? View,
    string? Status,
    Guid? SpecialtyId,
    Guid? SpecialistId,
    Guid? PatientId,
    string? Q,
    string? Cursor,
    int? Limit);
