namespace Clinica.Features.Health;

internal sealed class HealthFeature : IFeature
{
    public void AddServices(IServiceCollection services, IConfiguration configuration)
    {
    }

    public void MapEndpoints(IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/health").WithTags("Health").AllowAnonymous();

        group.MapGet("/live", () => TypedResults.Ok(new { status = "healthy" }));

        group.MapGet("/ready", async Task<IResult> (IServiceProvider services, DbSession session, CancellationToken cancellationToken) =>
        {
            try
            {
                await session.Connection.OpenAsync(cancellationToken);
                if (await services.HasPendingMigrationsAsync(cancellationToken))
                {
                    return TypedResults.Json(new { status = "migrating" }, statusCode: StatusCodes.Status503ServiceUnavailable);
                }

                return TypedResults.Ok(new { status = "ready" });
            }
            catch (Exception ex) when (ex is Npgsql.NpgsqlException or TimeoutException or InvalidOperationException)
            {
                return TypedResults.Json(new { status = "unavailable" }, statusCode: StatusCodes.Status503ServiceUnavailable);
            }
        });
    }
}
