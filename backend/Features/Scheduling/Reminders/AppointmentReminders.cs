using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Notifications.Contracts;
using Clinica.Features.Scheduling.Appointments;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.Reminders;

internal sealed class AppointmentReminders(
    DbSession session,
    SchedulingDbContext db,
    AppointmentNotices notices,
    IClinicModule clinic,
    TimeProvider time)
{
    public const int BatchSize = 50;

    public async Task<int> SendDueAsync(CancellationToken cancellationToken)
    {
        var rules = await clinic.GetRulesAsync(cancellationToken);
        if (rules.ReminderHours == 0)
        {
            return 0;
        }

        await session.BeginAsync(cancellationToken);
        var now = time.GetUtcNow();
        var horizon = now.AddHours(rules.ReminderHours);
        var lead = TimeSpan.FromHours(rules.ReminderHours);
        var due = await db.Appointments
            .FromSql($"""
                SELECT * FROM scheduling.appointments
                WHERE status IN ('Pending', 'Accepted')
                  AND reminder_sent_at IS NULL
                  AND confirmed_at IS NULL
                  AND starts_at > {now}
                  AND starts_at <= {horizon}
                  AND created_at <= starts_at - {lead}
                ORDER BY starts_at
                LIMIT {BatchSize}
                FOR UPDATE SKIP LOCKED
                """)
            .ToListAsync(cancellationToken);

        foreach (var appointment in due)
        {
            appointment.MarkReminded(now);
        }

        await db.SaveChangesAsync(cancellationToken);
        await notices.SendAsync([.. due.Select(a => (a, a.PatientId, EmailTemplate.AppointmentReminder, (string?)null))], cancellationToken);
        await session.CommitAsync(cancellationToken);
        return due.Count;
    }
}
