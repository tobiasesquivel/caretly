using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Notifications.Contracts;
using Clinica.Features.Scheduling.Appointments;
using Clinica.Features.Scheduling.Domain;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.Reactions;

internal sealed class AccountDisabledHandler(SchedulingDbContext db, IClinicModule clinic, AppointmentNotices notices, TimeProvider time)
    : IEventHandler<AccountDisabled>
{
    public async Task HandleAsync(AccountDisabled @event, CancellationToken cancellationToken)
    {
        var now = time.GetUtcNow();
        var open = await db.Appointments
            .Where(a => (a.PatientId == @event.AccountId || a.SpecialistId == @event.AccountId)
                && a.StartsAt > now
                && (a.Status == AppointmentStatus.Pending || a.Status == AppointmentStatus.Accepted))
            .ToListAsync(cancellationToken);
        if (open.Count == 0)
        {
            return;
        }

        var language = (await clinic.GetRulesAsync(cancellationToken)).DefaultLanguage;
        var reason = language switch
        {
            "en" => "The clinic disabled the account.",
            "pt" => "A clínica desativou a conta.",
            _ => "La clínica deshabilitó la cuenta.",
        };
        foreach (var appointment in open)
        {
            appointment.Cancel(reason, Role.Admin, now);
        }

        await db.SaveChangesAsync(cancellationToken);
        await notices.SendAsync(
            [
                .. open.Select(a => (a, a.PatientId == @event.AccountId ? a.SpecialistId : a.PatientId, EmailTemplate.AppointmentCancelled, (string?)reason)),
            ],
            cancellationToken);
    }
}
