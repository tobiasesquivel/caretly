using System.Data;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;

namespace Clinica.Infrastructure.Persistence;

public sealed class DbSession(NpgsqlDataSource dataSource) : IAsyncDisposable, IDisposable
{
    private readonly List<DbContext> contexts = [];
    private NpgsqlConnection? connection;

    public NpgsqlConnection Connection => connection ??= dataSource.CreateConnection();

    public NpgsqlTransaction? Transaction { get; private set; }

    public async Task BeginAsync(CancellationToken cancellationToken)
    {
        if (Transaction is not null)
        {
            return;
        }

        if (Connection.State != ConnectionState.Open)
        {
            await Connection.OpenAsync(cancellationToken);
        }

        Transaction = await Connection.BeginTransactionAsync(cancellationToken);
        foreach (var context in contexts)
        {
            Enlist(context);
        }
    }

    public async Task CommitAsync(CancellationToken cancellationToken)
    {
        if (Transaction is null)
        {
            return;
        }

        await Transaction.CommitAsync(cancellationToken);
        await EndAsync();
    }

    public async Task RollbackAsync()
    {
        if (Transaction is null)
        {
            return;
        }

        await Transaction.RollbackAsync(CancellationToken.None);
        await EndAsync();
    }

    public async ValueTask DisposeAsync()
    {
        if (Transaction is not null)
        {
            await Transaction.DisposeAsync();
        }

        if (connection is not null)
        {
            await connection.DisposeAsync();
        }
    }

    public void Dispose()
    {
        Transaction?.Dispose();
        connection?.Dispose();
    }

    internal void Register(DbContext context) => contexts.Add(context);

    internal void Enlist(DbContext context)
    {
        if (Transaction is not null && context.Database.CurrentTransaction?.GetDbTransaction() != Transaction)
        {
            context.Database.UseTransaction(Transaction);
        }
    }

    private async Task EndAsync()
    {
        foreach (var context in contexts)
        {
            if (context.Database.CurrentTransaction is not null)
            {
                context.Database.UseTransaction(null);
            }
        }

        await Transaction!.DisposeAsync();
        Transaction = null;
    }
}
