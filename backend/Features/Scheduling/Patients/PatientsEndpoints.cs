namespace Clinica.Features.Scheduling.Patients;

internal static class PatientsEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/patients").WithTags("Patients");

        group.MapGet("/", async (string? q, string? cursor, int? limit, PatientsHandler handler, CancellationToken cancellationToken) =>
            TypedResults.Ok(await handler.ListAsync(q, cursor, limit, cancellationToken)))
            .RequireAuthorization(Policies.Specialist);

        group.MapGet("/me/history", async (ICurrentUser user, PatientsHandler handler, CancellationToken cancellationToken) =>
            (await handler.HistoryAsync(user.Id, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Patient);

        group.MapGet("/{id:guid}/history", async (Guid id, PatientsHandler handler, CancellationToken cancellationToken) =>
            (await handler.HistoryAsync(id, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Staff);
    }
}
