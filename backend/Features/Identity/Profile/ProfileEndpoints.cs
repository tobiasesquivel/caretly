namespace Clinica.Features.Identity.Profile;

internal static class ProfileEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/people/me").WithTags("Profile").RequireAuthorization();

        group.MapGet("/", async (ProfileHandler handler, ICurrentUser user, CancellationToken cancellationToken) =>
            (await handler.GetAsync(user.Id, cancellationToken)).ToOk());

        group.MapPut("/", async (UpdateProfileRequest request, ProfileHandler handler, CancellationToken cancellationToken) =>
            (await handler.UpdateAsync(request, cancellationToken)).ToOk())
            .Validate<UpdateProfileRequest>()
            .WithTransaction();

        group.MapPut("/images/{slot}", async (string slot, IFormFile file, ProfileHandler handler, CancellationToken cancellationToken) =>
            (await handler.ReplaceImageAsync(slot, file, cancellationToken)).ToOk())
            .DisableAntiforgery()
            .WithTransaction();
    }
}
