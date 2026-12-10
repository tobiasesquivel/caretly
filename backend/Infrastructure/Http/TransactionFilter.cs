using Clinica.Infrastructure.Persistence;

namespace Clinica.Infrastructure.Http;

internal sealed class TransactionFilter(DbSession session) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var cancellationToken = context.HttpContext.RequestAborted;
        await session.BeginAsync(cancellationToken);
        try
        {
            var result = await next(context);
            if (result is IStatusCodeHttpResult { StatusCode: >= 400 })
            {
                await session.RollbackAsync();
            }
            else
            {
                await session.CommitAsync(cancellationToken);
            }

            return result;
        }
        catch
        {
            await session.RollbackAsync();
            throw;
        }
    }
}
