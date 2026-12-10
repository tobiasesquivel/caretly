using System.Globalization;
using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Notifications.Contracts;
using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Appointments;

internal sealed class AppointmentNotices(IIdentityModule identity, IClinicModule clinic, INotificationsModule notifications, IConfiguration configuration)
{
    public async Task SendAsync(IReadOnlyList<(Appointment Appointment, Guid To, EmailTemplate Template, string? Reason)> notices, CancellationToken cancellationToken)
    {
        if (notices.Count == 0)
        {
            return;
        }

        var people = await identity.GetPeopleAsync([.. notices.Select(n => n.To).Distinct()], cancellationToken);
        var rules = await clinic.GetRulesAsync(cancellationToken);
        var emails = new List<EmailRequest>();
        var publicUrl = configuration["PublicUrl"]?.TrimEnd('/');
        foreach (var (appointment, to, template, reason) in notices)
        {
            if (!people.TryGetValue(to, out var person) || person.Status != AccountStatus.Active)
            {
                continue;
            }

            var culture = CultureInfo.GetCultureInfo(person.Language switch { "en" => "en-US", "pt" => "pt-BR", _ => "es-AR" });
            var when = rules.ToLocal(appointment.StartsAt).ToString("dddd d 'de' MMMM, HH:mm", culture);
            if (person.Language == "en")
            {
                when = rules.ToLocal(appointment.StartsAt).ToString("dddd, MMMM d, h:mm tt", culture);
            }

            emails.Add(new EmailRequest(person.Email, person.Language, template, new Dictionary<string, string>
            {
                ["patient"] = appointment.PatientName,
                ["specialist"] = appointment.SpecialistName,
                ["specialty"] = appointment.SpecialtyName,
                ["other"] = to == appointment.PatientId ? appointment.SpecialistName : appointment.PatientName,
                ["when"] = culture.TextInfo.ToTitleCase(when[..1]) + when[1..],
                ["reason"] = reason ?? string.Empty,
                ["actionUrl"] = publicUrl is null ? string.Empty : $"{publicUrl}/app/turnos?turno={appointment.Id}",
            }));
        }

        await notifications.EnqueueAsync(emails, cancellationToken);
    }
}
