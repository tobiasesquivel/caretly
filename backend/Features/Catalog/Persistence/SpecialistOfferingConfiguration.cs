using Clinica.Features.Catalog.Domain;

namespace Clinica.Features.Catalog.Persistence;

internal sealed class SpecialistOfferingConfiguration : IEntityTypeConfiguration<SpecialistOffering>
{
    public void Configure(EntityTypeBuilder<SpecialistOffering> builder)
    {
        builder.ToTable("specialist_specialties");
        builder.HasKey(x => new { x.SpecialistId, x.SpecialtyId });
        builder.HasIndex(x => x.SpecialtyId);
        builder.HasOne<Specialty>().WithMany().HasForeignKey(x => x.SpecialtyId).OnDelete(DeleteBehavior.Restrict);
    }
}
