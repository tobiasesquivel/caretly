using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Notifications.Contracts;
using Clinica.Features.Notifications.Domain;
using Clinica.Features.Notifications.Persistence;
using Clinica.Features.Notifications.Templates;

namespace Clinica.Features.Notifications;

internal sealed class NotificationsModule(NotificationsDbContext db, IClinicModule clinic, TimeProvider time) : INotificationsModule
{
    public async Task EnqueueAsync(IReadOnlyCollection<EmailRequest> emails, CancellationToken cancellationToken)
    {
        if (emails.Count == 0)
        {
            return;
        }

        var rules = await clinic.GetRulesAsync(cancellationToken);
        var now = time.GetUtcNow();
        foreach (var email in emails)
        {
            var (subject, html, text) = EmailRenderer.Render(email, rules);
            db.Emails.Add(EmailMessage.Create(email.To, subject, html, text, now));
        }

        await db.SaveChangesAsync(cancellationToken);
    }
}
