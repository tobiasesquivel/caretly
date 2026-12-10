namespace Clinica.Features.Notifications.Domain;

internal sealed class EmailMessage
{
    public const int MaxAttempts = 6;

    private EmailMessage()
    {
    }

    public Guid Id { get; private set; }

    public string To { get; private set; } = string.Empty;

    public string Subject { get; private set; } = string.Empty;

    public string HtmlBody { get; private set; } = string.Empty;

    public string TextBody { get; private set; } = string.Empty;

    public EmailStatus Status { get; private set; }

    public int Attempts { get; private set; }

    public DateTimeOffset NextAttemptAt { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset? SentAt { get; private set; }

    public string? LastError { get; private set; }

    public static EmailMessage Create(string to, string subject, string html, string text, DateTimeOffset now) => new()
    {
        Id = Guid.CreateVersion7(),
        To = to,
        Subject = subject,
        HtmlBody = html,
        TextBody = text,
        Status = EmailStatus.Pending,
        NextAttemptAt = now,
        CreatedAt = now,
    };

    public void MarkSent(DateTimeOffset now)
    {
        Status = EmailStatus.Sent;
        SentAt = now;
        Attempts++;
        LastError = null;
    }

    public void MarkSkipped(DateTimeOffset now)
    {
        Status = EmailStatus.Skipped;
        SentAt = now;
    }

    public void MarkFailed(string error, DateTimeOffset now)
    {
        Attempts++;
        LastError = error.Length > 1000 ? error[..1000] : error;
        if (Attempts >= MaxAttempts)
        {
            Status = EmailStatus.Failed;
            return;
        }

        NextAttemptAt = now.AddSeconds(Math.Pow(2, Attempts) * 15);
    }
}
