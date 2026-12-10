namespace Clinica.Features.Notifications.Dispatch;

internal sealed class SmtpOptions
{
    public string? Host { get; set; }

    public int Port { get; set; } = 25;

    public bool UseSsl { get; set; }

    public string? User { get; set; }

    public string? Password { get; set; }

    public string FromAddress { get; set; } = "no-reply@clinica.local";
}
