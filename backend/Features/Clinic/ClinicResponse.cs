using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Clinic.Domain;

namespace Clinica.Features.Clinic;

internal sealed record ClinicResponse(
    string Name,
    string? Tagline,
    string? LogoUrl,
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
    bool DemoEnabled,
    int Version)
{
    public static ClinicResponse From(ClinicSettings s, bool demoEnabled) => new(
        s.Name,
        s.Tagline,
        FileUrl.For(s.LogoFileId),
        s.BrandColor,
        s.Address,
        s.Phone,
        s.Email,
        s.Website,
        s.TimeZone,
        s.DefaultLanguage,
        [.. s.OpeningHours.OrderBy(d => d.Day)],
        s.MinAppointmentMinutes,
        s.BookingWindowDays,
        s.CancellationNoticeHours,
        s.ReminderHours,
        s.AllowPatientRegistration,
        s.AllowSpecialistRegistration,
        s.RequireEmailVerification,
        s.RequireSpecialistApproval,
        s.CaptchaEnabled,
        demoEnabled,
        s.Version);
}
