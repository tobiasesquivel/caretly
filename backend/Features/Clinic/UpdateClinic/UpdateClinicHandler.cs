using Clinica.Features.Clinic.Persistence;

namespace Clinica.Features.Clinic.UpdateClinic;

internal sealed class UpdateClinicHandler(ClinicDbContext db, ClinicModule module, IConfiguration configuration)
{
    public async Task<ErrorOr<ClinicResponse>> HandleAsync(UpdateClinicRequest request, CancellationToken cancellationToken)
    {
        if (request.OpeningHours.Any(d => d.IsOpen && d.Opens >= d.Closes))
        {
            return ClinicErrors.InvalidHours;
        }

        var settings = await db.Settings.SingleAsync(cancellationToken);
        if (settings.Version != request.Version)
        {
            return ClinicErrors.Conflict;
        }

        settings.Name = request.Name.Trim();
        settings.Tagline = request.Tagline?.Trim();
        settings.BrandColor = request.BrandColor.ToUpperInvariant();
        settings.Address = request.Address?.Trim();
        settings.Phone = request.Phone?.Trim();
        settings.Email = request.Email?.Trim();
        settings.Website = request.Website?.Trim();
        settings.TimeZone = request.TimeZone;
        settings.DefaultLanguage = request.DefaultLanguage;
        settings.OpeningHours = [.. request.OpeningHours.OrderBy(d => d.Day)];
        settings.MinAppointmentMinutes = request.MinAppointmentMinutes;
        settings.BookingWindowDays = request.BookingWindowDays;
        settings.CancellationNoticeHours = request.CancellationNoticeHours;
        settings.ReminderHours = request.ReminderHours;
        settings.AllowPatientRegistration = request.AllowPatientRegistration;
        settings.AllowSpecialistRegistration = request.AllowSpecialistRegistration;
        settings.RequireEmailVerification = request.RequireEmailVerification;
        settings.RequireSpecialistApproval = request.RequireSpecialistApproval;
        settings.CaptchaEnabled = request.CaptchaEnabled;

        await db.SaveChangesAsync(cancellationToken);
        module.Invalidate();
        return ClinicResponse.From(settings, configuration.GetValue("Demo:Enabled", false));
    }
}
