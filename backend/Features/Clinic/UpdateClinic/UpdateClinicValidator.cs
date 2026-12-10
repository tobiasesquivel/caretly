namespace Clinica.Features.Clinic.UpdateClinic;

internal sealed class UpdateClinicValidator : AbstractValidator<UpdateClinicRequest>
{
    private static readonly string[] Languages = ["es", "en", "pt"];

    public UpdateClinicValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(80);
        RuleFor(x => x.Tagline).MaximumLength(140);
        RuleFor(x => x.BrandColor).NotEmpty().Matches("^#[0-9A-Fa-f]{6}$");
        RuleFor(x => x.Address).MaximumLength(200);
        RuleFor(x => x.Phone).MaximumLength(40);
        RuleFor(x => x.Email).MaximumLength(254).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Website).MaximumLength(200);
        RuleFor(x => x.TimeZone).NotEmpty().Must(zone => TimeZoneInfo.TryFindSystemTimeZoneById(zone, out _))
            .WithMessage("Unknown time zone.");
        RuleFor(x => x.DefaultLanguage).Must(Languages.Contains).WithMessage("Language must be es, en or pt.");
        RuleFor(x => x.OpeningHours).NotNull().Must(h => h.Count == 7 && h.Select(d => d.Day).Distinct().Count() == 7 && h.All(d => d.Day is >= 0 and <= 6))
            .WithMessage("Opening hours need one row per day of the week.");
        RuleFor(x => x.MinAppointmentMinutes).InclusiveBetween(5, 240);
        RuleFor(x => x.BookingWindowDays).InclusiveBetween(1, 120);
        RuleFor(x => x.CancellationNoticeHours).InclusiveBetween(0, 168);
        RuleFor(x => x.ReminderHours).InclusiveBetween(0, 168);
    }
}
