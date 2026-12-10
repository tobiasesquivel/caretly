using Clinica.Features.Identity.Domain;

namespace Clinica.Features.Identity.Persistence;

internal sealed class VerificationCodeConfiguration : IEntityTypeConfiguration<VerificationCode>
{
    public void Configure(EntityTypeBuilder<VerificationCode> builder)
    {
        builder.ToTable("verification_codes");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Purpose).HasConversion<string>().HasMaxLength(24);
        builder.HasIndex(x => new { x.AccountId, x.Purpose, x.CreatedAt });
        builder.HasOne<Account>().WithMany().HasForeignKey(x => x.AccountId).OnDelete(DeleteBehavior.Cascade);
    }
}
