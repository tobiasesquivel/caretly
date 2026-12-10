namespace Clinica.Features.Catalog.Insurances;

internal static class InsurancesEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/insurances").WithTags("Insurances");

        group.MapGet("/", async (bool? includeInactive, ICurrentUser user, InsurancesHandler handler, CancellationToken cancellationToken) =>
            TypedResults.Ok(await handler.ListAsync(includeInactive == true && user.IsAuthenticated && user.Role == Role.Admin, cancellationToken)))
            .AllowAnonymous();

        group.MapPost("/", async (InsuranceRequest request, InsurancesHandler handler, CancellationToken cancellationToken) =>
            (await handler.CreateAsync(request, cancellationToken)).ToCreated(i => $"/api/v1/insurances/{i.Id}"))
            .RequireAuthorization(Policies.Admin)
            .Validate<InsuranceRequest>()
            .WithTransaction()
            .WithIdempotency();

        group.MapPut("/{id:guid}", async (Guid id, InsuranceRequest request, InsurancesHandler handler, CancellationToken cancellationToken) =>
            (await handler.UpdateAsync(id, request, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Admin)
            .Validate<InsuranceRequest>()
            .WithTransaction();
    }
}
