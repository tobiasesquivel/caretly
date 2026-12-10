using Clinica.Features.Clinic.Domain;

namespace Clinica.Features.Clinic.Persistence;

internal sealed class ClinicDbContext(DbContextOptions<ClinicDbContext> options, DbSession session)
    : ModuleDbContext(options, session)
{
    public const string SchemaName = "clinic";

    public override string Schema => SchemaName;

    public DbSet<ClinicSettings> Settings => Set<ClinicSettings>();
}
