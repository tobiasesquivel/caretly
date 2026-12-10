namespace Clinica.Features.Scheduling.Booking;

internal static class BookAppointmentEndpoint
{
    public static void Map(RouteGroupBuilder appointments) =>
        appointments.MapPost("/", async (BookAppointmentRequest request, BookAppointmentHandler handler, CancellationToken cancellationToken) =>
            (await handler.HandleAsync(request, cancellationToken)).ToCreated(a => $"/api/v1/appointments/{a.Id}"))
            .RequireAuthorization(Policies.PatientOrAdmin)
            .WithTransaction()
            .WithIdempotency();
}
