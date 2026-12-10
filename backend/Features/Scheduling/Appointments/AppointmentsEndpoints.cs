namespace Clinica.Features.Scheduling.Appointments;

internal static class AppointmentsEndpoints
{
    public static void Map(RouteGroupBuilder appointments)
    {
        appointments.MapGet("/", async ([AsParameters] AppointmentsQuery query, AppointmentsHandler handler, CancellationToken cancellationToken) =>
            TypedResults.Ok(await handler.ListAsync(query, cancellationToken)));

        appointments.MapGet("/summary", async (AppointmentsHandler handler, CancellationToken cancellationToken) =>
            TypedResults.Ok(await handler.SummaryAsync(cancellationToken)));

        appointments.MapGet("/{id:guid}", async (Guid id, AppointmentsHandler handler, CancellationToken cancellationToken) =>
            (await handler.GetAsync(id, cancellationToken)).ToOk());
    }
}
