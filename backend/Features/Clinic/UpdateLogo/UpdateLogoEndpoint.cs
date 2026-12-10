namespace Clinica.Features.Clinic.UpdateLogo;

internal static class UpdateLogoEndpoint
{
    public static void Map(RouteGroupBuilder group)
    {
        group.MapPut("/logo", async (IFormFile file, UpdateLogoHandler handler, CancellationToken cancellationToken) =>
            (await handler.HandleAsync(file, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Admin)
            .DisableAntiforgery()
            .WithTransaction();

        group.MapDelete("/logo", async (UpdateLogoHandler handler, CancellationToken cancellationToken) =>
            (await handler.HandleAsync(null, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Admin)
            .WithTransaction();
    }
}
