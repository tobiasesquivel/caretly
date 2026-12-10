using Clinica.Features.Notifications.Domain;

namespace Clinica.Features.Notifications.Persistence;

internal sealed class EmailMessageConfiguration : IEntityTypeConfiguration<EmailMessage>
{
    public void Configure(EntityTypeBuilder<EmailMessage> builder)
    {
        builder.ToTable("email_messages");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.To).HasMaxLength(254);
        builder.Property(x => x.Subject).HasMaxLength(200);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.LastError).HasMaxLength(1000);
        builder.HasIndex(x => new { x.Status, x.NextAttemptAt });
    }
}
