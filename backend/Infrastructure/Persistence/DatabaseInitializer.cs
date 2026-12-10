namespace Clinica.Infrastructure.Persistence;

public static class DatabaseInitializer
{
    private const long LockKey = 7_401_225_116;

    public static async Task InitializeDatabaseAsync(this IServiceProvider services, CancellationToken cancellationToken)
    {
        await using var scope = services.CreateAsyncScope();
        var provider = scope.ServiceProvider;
        var logger = provider.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(DatabaseInitializer));
        var session = provider.GetRequiredService<DbSession>();
        await session.Connection.OpenAsync(cancellationToken);

        await using (var command = session.Connection.CreateCommand())
        {
            command.CommandText = $"SELECT pg_advisory_lock({LockKey})";
            await command.ExecuteNonQueryAsync(cancellationToken);
        }

        try
        {
            foreach (var module in provider.GetServices<ModuleContextType>())
            {
                var context = (DbContext)provider.GetRequiredService(module.ContextType);
                await context.Database.MigrateAsync(cancellationToken);
                logger.LogInformation("Migrated {Context}", module.ContextType.Name);
            }

            foreach (var seeder in provider.GetServices<IDatabaseSeeder>().OrderBy(s => s.Order))
            {
                await session.BeginAsync(cancellationToken);
                await seeder.SeedAsync(cancellationToken);
                await session.CommitAsync(cancellationToken);
                logger.LogInformation("Seeded {Seeder}", seeder.GetType().Name);
            }
        }
        finally
        {
            await using var unlock = session.Connection.CreateCommand();
            unlock.CommandText = $"SELECT pg_advisory_unlock({LockKey})";
            await unlock.ExecuteNonQueryAsync(CancellationToken.None);
        }
    }

    public static async Task<bool> HasPendingMigrationsAsync(this IServiceProvider provider, CancellationToken cancellationToken)
    {
        foreach (var module in provider.GetServices<ModuleContextType>())
        {
            var context = (DbContext)provider.GetRequiredService(module.ContextType);
            if ((await context.Database.GetPendingMigrationsAsync(cancellationToken)).Any())
            {
                return true;
            }
        }

        return false;
    }
}
