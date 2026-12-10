namespace Clinica.Infrastructure.Persistence;

public interface IDatabaseSeeder
{
    int Order { get; }

    Task SeedAsync(CancellationToken cancellationToken);
}
