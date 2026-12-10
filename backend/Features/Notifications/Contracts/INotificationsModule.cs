namespace Clinica.Features.Notifications.Contracts;

public interface INotificationsModule
{
    Task EnqueueAsync(IReadOnlyCollection<EmailRequest> emails, CancellationToken cancellationToken);
}
