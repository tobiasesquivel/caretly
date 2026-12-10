using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;

namespace Clinica.Infrastructure.Persistence;

public sealed class PlatformDbContext(DbContextOptions<PlatformDbContext> options, DbSession session)
    : ModuleDbContext(options, session), IDataProtectionKeyContext
{
    public override string Schema => "platform";

    public DbSet<IdempotencyRecord> IdempotencyRecords => Set<IdempotencyRecord>();

    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<IdempotencyRecord>(entity =>
        {
            entity.ToTable("idempotency_keys");
            entity.HasKey(x => new { x.Scope, x.Key });
            entity.Property(x => x.Scope).HasMaxLength(64);
            entity.Property(x => x.Key).HasMaxLength(128);
            entity.Property(x => x.Endpoint).HasMaxLength(256);
            entity.Property(x => x.Body).HasColumnType("jsonb");
            entity.HasIndex(x => x.CreatedAt);
        });
        modelBuilder.Entity<DataProtectionKey>().ToTable("data_protection_keys");
    }
}
