using Clinica.Features.Notifications.Domain;

namespace Clinica.Features.Notifications.Persistence;

internal sealed class NotificationsDbContext(DbContextOptions<NotificationsDbContext> options, DbSession session)
    : ModuleDbContext(options, session)
{
    public const string SchemaName = "notifications";

    public override string Schema => SchemaName;

    public DbSet<EmailMessage> Emails => Set<EmailMessage>();
}
