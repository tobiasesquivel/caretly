using Clinica.Features.Catalog.Domain;

namespace Clinica.Features.Catalog.Persistence;

internal sealed class SpecialtyConfiguration : IEntityTypeConfiguration<Specialty>
{
    public void Configure(EntityTypeBuilder<Specialty> builder)
    {
        builder.ToTable("specialties");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Name).HasMaxLength(60);
        builder.Property(x => x.NormalizedName).HasMaxLength(60);
        builder.Property(x => x.Description).HasMaxLength(280);
        builder.Property(x => x.Icon).HasMaxLength(24);
        builder.HasIndex(x => x.NormalizedName).IsUnique();
    }
}
