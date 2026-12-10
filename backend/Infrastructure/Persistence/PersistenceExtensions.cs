using Npgsql;

namespace Clinica.Infrastructure.Persistence;

public static class PersistenceExtensions
{
    public static IServiceCollection AddModuleDbContext<TContext>(this IServiceCollection services, string schema)
        where TContext : ModuleDbContext
    {
        services.AddDbContext<TContext>((sp, options) =>
            options
                .UseNpgsql(
                    sp.GetRequiredService<DbSession>().Connection,
                    npgsql => npgsql.MigrationsHistoryTable("__migrations", schema))
                .UseSnakeCaseNamingConvention());
        services.AddSingleton(new ModuleContextType(typeof(TContext)));
        return services;
    }

    public static bool IsUniqueViolation(this DbUpdateException exception, string? constraint = null) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } pg
        && (constraint is null || pg.ConstraintName == constraint);
}
