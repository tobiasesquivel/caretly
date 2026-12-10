namespace Clinica.Features.Catalog.Specialists;

internal static class SpecialistsEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/specialists").WithTags("Specialists");

        group.MapGet("/", async (Guid? specialtyId, SpecialistsHandler handler, CancellationToken cancellationToken) =>
            TypedResults.Ok(await handler.ListAsync(specialtyId, cancellationToken)))
            .RequireAuthorization();

        group.MapPut("/me/specialties", async (UpdateMyOfferingsRequest request, SpecialistsHandler handler, CancellationToken cancellationToken) =>
            (await handler.UpdateMineAsync(request, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Specialist)
            .WithTransaction();
    }
}
