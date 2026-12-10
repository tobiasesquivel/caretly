namespace Clinica.Features.Scheduling.Slots;

internal static class SlotsEndpoint
{
    public static void Map(RouteGroupBuilder api) =>
        api.MapGet("/specialists/{id:guid}/slots", async (Guid id, Guid specialtyId, ICurrentUser user, SlotFinder finder, CancellationToken cancellationToken) =>
            (await finder.FindAsync(id, specialtyId, user.Role == Role.Patient ? user.Id : null, cancellationToken)).ToOk())
            .WithTags("Booking")
            .RequireAuthorization();
}
