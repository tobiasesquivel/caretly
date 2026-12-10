namespace Clinica.Features.Clinic.UpdateClinic;

internal static class UpdateClinicEndpoint
{
    public static void Map(RouteGroupBuilder group) =>
        group.MapPut("/", async (UpdateClinicRequest request, UpdateClinicHandler handler, CancellationToken cancellationToken) =>
            (await handler.HandleAsync(request, cancellationToken)).ToOk())
        .RequireAuthorization(Policies.Admin)
        .Validate<UpdateClinicRequest>()
        .WithTransaction();
}
