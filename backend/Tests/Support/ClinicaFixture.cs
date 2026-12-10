using Npgsql;
using Testcontainers.PostgreSql;

namespace Clinica.Tests.Support;

public sealed class ClinicaFixture : IAsyncLifetime
{
    private const string ConnectionVariable = "ConnectionStrings__Clinica";

    private PostgreSqlContainer? container;
    private string? previousConnectionVariable;

    public ClinicaFactory Factory { get; private set; } = null!;

    public TestClock Clock => Factory.Clock;

    public QueryCounter Queries => Factory.Queries;

    public string ConnectionString { get; private set; } = string.Empty;

    public async ValueTask InitializeAsync()
    {
        container = new PostgreSqlBuilder("postgres:18-alpine").Build();
        await container.StartAsync();
        ConnectionString = container.GetConnectionString();

        previousConnectionVariable = Environment.GetEnvironmentVariable(ConnectionVariable);
        Environment.SetEnvironmentVariable(ConnectionVariable, ConnectionString);
        Factory = new ClinicaFactory();
        _ = Factory.Server;
        await RequireAppOnTestDatabaseAsync();
    }

    public async ValueTask DisposeAsync()
    {
        if (Factory is not null)
        {
            await Factory.DisposeAsync();
        }

        Environment.SetEnvironmentVariable(ConnectionVariable, previousConnectionVariable);
        if (container is not null)
        {
            await container.DisposeAsync();
        }
    }

    private async Task RequireAppOnTestDatabaseAsync()
    {
        await using var connection = new NpgsqlConnection(ConnectionString);
        await connection.OpenAsync(TestContext.Current.CancellationToken);
        await using var command = new NpgsqlCommand("SELECT to_regclass('identity.accounts') IS NOT NULL", connection);
        var migrated = (bool?)await command.ExecuteScalarAsync(TestContext.Current.CancellationToken);
        if (migrated != true)
        {
            throw new InvalidOperationException("The app did not migrate the test database; refusing to run against another database.");
        }
    }
}
