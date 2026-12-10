using Clinica.Features.Catalog.Domain;

namespace Clinica.Features.Catalog.Persistence;

internal sealed class CatalogDbContext(DbContextOptions<CatalogDbContext> options, DbSession session)
    : ModuleDbContext(options, session)
{
    public const string SchemaName = "catalog";

    public override string Schema => SchemaName;

    public DbSet<Specialty> Specialties => Set<Specialty>();

    public DbSet<Insurance> Insurances => Set<Insurance>();

    public DbSet<SpecialistOffering> Offerings => Set<SpecialistOffering>();
}
