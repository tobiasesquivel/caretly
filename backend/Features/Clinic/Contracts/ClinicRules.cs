namespace Clinica.Features.Clinic.Contracts;

public sealed record ClinicRules(
    string Name,
    string BrandColor,
    string? LogoUrl,
    string? Address,
    string? Phone,
    string? Email,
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
    bool CaptchaEnabled)
{
    public TimeZoneInfo Zone => TimeZoneInfo.FindSystemTimeZoneById(TimeZone);

    public DateOnly Today(TimeProvider time) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(time.GetUtcNow(), Zone).DateTime);

    public DateTimeOffset ToInstant(DateOnly date, TimeOnly time)
    {
        var local = date.ToDateTime(time, DateTimeKind.Unspecified);
        return new DateTimeOffset(TimeZoneInfo.ConvertTimeToUtc(local, Zone), TimeSpan.Zero);
    }

    public DateTime ToLocal(DateTimeOffset instant) => TimeZoneInfo.ConvertTime(instant, Zone).DateTime;

    public OpeningDay HoursFor(DayOfWeek day) => OpeningHours.First(d => d.Day == (int)day);
}
