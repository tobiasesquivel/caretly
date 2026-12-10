using Clinica.Features.Clinic.Contracts;

namespace Clinica.Features.Clinic.Domain;

internal sealed class ClinicSettings : IVersioned
{
    public const int SingletonId = 1;

    public int Id { get; private set; } = SingletonId;

    public string Name { get; set; } = "Clínica Online";

    public string? Tagline { get; set; } = "Tu salud, a un toque.";

    public Guid? LogoFileId { get; set; }

    public string BrandColor { get; set; } = "#0A6CF1";

    public string? Address { get; set; }

    public string? Phone { get; set; }

    public string? Email { get; set; }

    public string? Website { get; set; }

    public string TimeZone { get; set; } = "America/Argentina/Buenos_Aires";

    public string DefaultLanguage { get; set; } = "es";

    public List<OpeningDay> OpeningHours { get; set; } = DefaultHours();

    public int MinAppointmentMinutes { get; set; } = 30;

    public int BookingWindowDays { get; set; } = 15;

    public int CancellationNoticeHours { get; set; } = 24;

    public int ReminderHours { get; set; } = 24;

    public bool AllowPatientRegistration { get; set; } = true;

    public bool AllowSpecialistRegistration { get; set; } = true;

    public bool RequireEmailVerification { get; set; } = true;

    public bool RequireSpecialistApproval { get; set; } = true;

    public bool CaptchaEnabled { get; set; } = true;

    public int Version { get; private set; }

    public static List<OpeningDay> DefaultHours() =>
    [
        new(0, false, new TimeOnly(8, 0), new TimeOnly(14, 0)),
        new(1, true, new TimeOnly(8, 0), new TimeOnly(19, 0)),
        new(2, true, new TimeOnly(8, 0), new TimeOnly(19, 0)),
        new(3, true, new TimeOnly(8, 0), new TimeOnly(19, 0)),
        new(4, true, new TimeOnly(8, 0), new TimeOnly(19, 0)),
        new(5, true, new TimeOnly(8, 0), new TimeOnly(19, 0)),
        new(6, true, new TimeOnly(8, 0), new TimeOnly(14, 0)),
    ];
}
