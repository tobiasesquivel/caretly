using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace Clinica.Infrastructure.Persistence;

public abstract class ModuleDbContext : DbContext
{
    private readonly DbSession session;

    protected ModuleDbContext(DbContextOptions options, DbSession session)
        : base(options)
    {
        this.session = session;
        session.Register(this);
    }

    public abstract string Schema { get; }

    public override async Task<int> SaveChangesAsync(
        bool acceptAllChangesOnSuccess,
        CancellationToken cancellationToken = default)
    {
        session.Enlist(this);
        BumpVersions();
        return await base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        session.Enlist(this);
        BumpVersions();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(Schema);
        var featureNamespace = GetType().Namespace!.Replace(".Persistence", string.Empty, StringComparison.Ordinal);
        modelBuilder.ApplyConfigurationsFromAssembly(
            GetType().Assembly,
            t => t.Namespace is { } ns && (ns == featureNamespace || ns.StartsWith(featureNamespace + ".", StringComparison.Ordinal)));

        foreach (var entity in modelBuilder.Model.GetEntityTypes())
        {
            if (typeof(IVersioned).IsAssignableFrom(entity.ClrType))
            {
                modelBuilder.Entity(entity.ClrType).Property(nameof(IVersioned.Version)).IsConcurrencyToken();
            }
        }
    }

    private void BumpVersions()
    {
        foreach (var entry in ChangeTracker.Entries<IVersioned>())
        {
            if (entry.State == EntityState.Modified)
            {
                PropertyEntry version = entry.Property(nameof(IVersioned.Version));
                version.CurrentValue = (int)version.OriginalValue! + 1;
            }
            else if (entry.State == EntityState.Added && entry.Entity.Version == 0)
            {
                entry.Property(nameof(IVersioned.Version)).CurrentValue = 1;
            }
        }
    }
}
