using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Notifications.Domain;
using Clinica.Features.Notifications.Persistence;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

namespace Clinica.Features.Notifications.Dispatch;

internal sealed class EmailDispatcher(
    IServiceScopeFactory scopes,
    IOptions<SmtpOptions> options,
    TimeProvider time,
    ILogger<EmailDispatcher> logger) : BackgroundService
{
    private const int BatchSize = 20;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(3), time);
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                while (await DispatchBatchAsync(stoppingToken) == BatchSize)
                {
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Email dispatch failed");
            }
        }
    }

    private async Task<int> DispatchBatchAsync(CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var session = scope.ServiceProvider.GetRequiredService<DbSession>();
        var db = scope.ServiceProvider.GetRequiredService<NotificationsDbContext>();
        var clinic = scope.ServiceProvider.GetRequiredService<IClinicModule>();

        await session.BeginAsync(cancellationToken);
        var now = time.GetUtcNow();
        var batch = await db.Emails
            .FromSql($"""
                SELECT * FROM notifications.email_messages
                WHERE status = 'Pending' AND next_attempt_at <= {now}
                ORDER BY next_attempt_at
                LIMIT {BatchSize}
                FOR UPDATE SKIP LOCKED
                """)
            .ToListAsync(cancellationToken);
        if (batch.Count == 0)
        {
            await session.CommitAsync(cancellationToken);
            return 0;
        }

        var smtp = options.Value;
        if (string.IsNullOrWhiteSpace(smtp.Host))
        {
            foreach (var email in batch)
            {
                logger.LogInformation("SMTP not configured; email to {To} with subject {Subject} skipped", email.To, email.Subject);
                email.MarkSkipped(now);
            }
        }
        else
        {
            var rules = await clinic.GetRulesAsync(cancellationToken);
            using var client = new SmtpClient();
            try
            {
                await client.ConnectAsync(smtp.Host, smtp.Port, smtp.UseSsl ? SecureSocketOptions.Auto : SecureSocketOptions.None, cancellationToken);
                if (!string.IsNullOrEmpty(smtp.User))
                {
                    await client.AuthenticateAsync(smtp.User, smtp.Password ?? string.Empty, cancellationToken);
                }

                foreach (var email in batch)
                {
                    try
                    {
                        var message = new MimeMessage();
                        message.From.Add(new MailboxAddress(rules.Name, smtp.FromAddress));
                        message.To.Add(MailboxAddress.Parse(email.To));
                        message.Subject = email.Subject;
                        message.Body = new BodyBuilder { HtmlBody = email.HtmlBody, TextBody = email.TextBody }.ToMessageBody();
                        await client.SendAsync(message, cancellationToken);
                        email.MarkSent(time.GetUtcNow());
                    }
                    catch (Exception ex) when (ex is not OperationCanceledException)
                    {
                        email.MarkFailed(ex.Message, time.GetUtcNow());
                    }
                }

                await client.DisconnectAsync(quit: true, cancellationToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "SMTP connection failed");
                foreach (var email in batch.Where(e => e.Status == EmailStatus.Pending && e.SentAt is null))
                {
                    email.MarkFailed(ex.Message, time.GetUtcNow());
                }
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        await session.CommitAsync(cancellationToken);
        return batch.Count;
    }
}
