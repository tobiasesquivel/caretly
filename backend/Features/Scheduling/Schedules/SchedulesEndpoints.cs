namespace Clinica.Features.Scheduling.Schedules;

internal static class SchedulesEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/schedules/me").WithTags("Schedules").RequireAuthorization(Policies.Specialist);

        group.MapGet("/", async (SchedulesHandler handler, CancellationToken cancellationToken) =>
            TypedResults.Ok(await handler.GetMineAsync(cancellationToken)));

        group.MapPut("/", async (UpdateScheduleRequest request, SchedulesHandler handler, CancellationToken cancellationToken) =>
            (await handler.UpdateMineAsync(request, cancellationToken)).ToOk())
            .Validate<UpdateScheduleRequest>()
            .WithTransaction();
    }
}
