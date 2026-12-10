namespace Clinica.Features.Catalog.Specialties;

internal static class SpecialtiesEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/specialties").WithTags("Specialties");

        group.MapGet("/", async (bool? includeInactive, ICurrentUser user, SpecialtiesHandler handler, CancellationToken cancellationToken) =>
            TypedResults.Ok(await handler.ListAsync(includeInactive == true && user.IsAuthenticated && user.Role == Role.Admin, cancellationToken)))
            .AllowAnonymous();

        group.MapPost("/", async (SpecialtyRequest request, SpecialtiesHandler handler, CancellationToken cancellationToken) =>
            (await handler.CreateAsync(request, cancellationToken)).ToCreated(s => $"/api/v1/specialties/{s.Id}"))
            .RequireAuthorization(Policies.Admin)
            .Validate<SpecialtyRequest>()
            .WithTransaction()
            .WithIdempotency();

        group.MapPut("/{id:guid}", async (Guid id, SpecialtyRequest request, SpecialtiesHandler handler, CancellationToken cancellationToken) =>
            (await handler.UpdateAsync(id, request, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Admin)
            .Validate<SpecialtyRequest>()
            .WithTransaction();
    }
}
