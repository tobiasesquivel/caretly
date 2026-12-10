using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Persistence;

internal sealed class SchedulingDbContext(DbContextOptions<SchedulingDbContext> options, DbSession session)
    : ModuleDbContext(options, session)
{
    public const string SchemaName = "scheduling";

    public override string Schema => SchemaName;

    public DbSet<Appointment> Appointments => Set<Appointment>();

    public DbSet<Schedule> Schedules => Set<Schedule>();

    public DbSet<RecordField> RecordFields => Set<RecordField>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasPostgresExtension("pg_trgm");
        base.OnModelCreating(modelBuilder);
    }
}
