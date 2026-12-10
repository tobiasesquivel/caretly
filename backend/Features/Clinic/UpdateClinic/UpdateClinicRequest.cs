using Clinica.Features.Clinic.Contracts;

namespace Clinica.Features.Clinic.UpdateClinic;

internal sealed record UpdateClinicRequest(
    string Name,
    string? Tagline,
    string BrandColor,
    string? Address,
    string? Phone,
    string? Email,
    string? Website,
    string TimeZone,
    string DefaultLanguage,
    IReadOnlyList<OpeningDay> OpeningHours,
    int MinAppointmentMinutes,
    int BookingWindowDays,
    int CancellationNoticeHours,
    int ReminderHours,
    bool AllowPatientRegistration,
    bool AllowSpecialistRegistration,
    bool RequireEmailVerification,
    bool RequireSpecialistApproval,
    bool CaptchaEnabled,
    int Version);
