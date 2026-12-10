using Clinica.Features.Identity.Domain;

namespace Clinica.Features.Identity.Persistence;

internal sealed class AccountConfiguration : IEntityTypeConfiguration<Account>
{
    public void Configure(EntityTypeBuilder<Account> builder)
    {
        builder.ToTable("accounts");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Email).HasMaxLength(254);
        builder.Property(x => x.PasswordHash).HasMaxLength(200);
        builder.Property(x => x.Role).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(24);
        builder.Property(x => x.Language).HasMaxLength(2);
        builder.Property(x => x.FirstName).HasMaxLength(60);
        builder.Property(x => x.LastName).HasMaxLength(60);
        builder.Property(x => x.NationalId).HasMaxLength(12);
        builder.Property(x => x.Phone).HasMaxLength(40);
        builder.Property(x => x.InsuranceNumber).HasMaxLength(40);
        builder.Property(x => x.Bio).HasMaxLength(500);
        builder.Ignore(x => x.FullName);
        builder.HasIndex(x => x.Email).IsUnique();
        builder.HasIndex(x => x.NationalId).IsUnique();
        builder.HasIndex(x => new { x.CreatedAt, x.Id });
        builder.HasIndex(x => new { x.Role, x.Status });
        builder.HasIndex(x => x.SearchText).HasMethod("gin").HasOperators("gin_trgm_ops");
    }
}
