using Clinica.Features.Catalog.Domain;

namespace Clinica.Features.Catalog.Persistence;

internal sealed class InsuranceConfiguration : IEntityTypeConfiguration<Insurance>
{
    public void Configure(EntityTypeBuilder<Insurance> builder)
    {
        builder.ToTable("insurances");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Name).HasMaxLength(60);
        builder.Property(x => x.NormalizedName).HasMaxLength(60);
        builder.HasIndex(x => x.NormalizedName).IsUnique();
    }
}
