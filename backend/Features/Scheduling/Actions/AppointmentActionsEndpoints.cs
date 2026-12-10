namespace Clinica.Features.Scheduling.Actions;

internal static class AppointmentActionsEndpoints
{
    public static void Map(RouteGroupBuilder appointments)
    {
        appointments.MapPost("/{id:guid}/accept", async (Guid id, VersionRequest request, AppointmentActionsHandler handler, CancellationToken cancellationToken) =>
            (await handler.AcceptAsync(id, request, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Specialist)
            .WithTransaction();

        appointments.MapPost("/{id:guid}/reject", async (Guid id, ReasonRequest request, AppointmentActionsHandler handler, CancellationToken cancellationToken) =>
            (await handler.RejectAsync(id, request, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Specialist)
            .Validate<ReasonRequest>()
            .WithTransaction();

        appointments.MapPost("/{id:guid}/cancel", async (Guid id, ReasonRequest request, AppointmentActionsHandler handler, CancellationToken cancellationToken) =>
            (await handler.CancelAsync(id, request, cancellationToken)).ToOk())
            .Validate<ReasonRequest>()
            .WithTransaction();

        appointments.MapPost("/{id:guid}/complete", async (Guid id, CompleteRequest request, AppointmentActionsHandler handler, CancellationToken cancellationToken) =>
            (await handler.CompleteAsync(id, request, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Specialist)
            .Validate<CompleteRequest>()
            .WithTransaction();

        appointments.MapPost("/{id:guid}/confirm", async (Guid id, VersionRequest request, AppointmentActionsHandler handler, CancellationToken cancellationToken) =>
            (await handler.ConfirmAsync(id, request, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Patient)
            .WithTransaction();

        appointments.MapPost("/{id:guid}/check-in", async (Guid id, VersionRequest request, AppointmentActionsHandler handler, CancellationToken cancellationToken) =>
            (await handler.CheckInAsync(id, request, cancellationToken)).ToOk())
            .WithTransaction();

        appointments.MapPost("/{id:guid}/no-show", async (Guid id, VersionRequest request, AppointmentActionsHandler handler, CancellationToken cancellationToken) =>
            (await handler.NoShowAsync(id, request, cancellationToken)).ToOk())
            .WithTransaction();

        appointments.MapPost("/{id:guid}/rating", async (Guid id, RatingRequest request, AppointmentActionsHandler handler, CancellationToken cancellationToken) =>
            (await handler.RateAsync(id, request, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Patient)
            .Validate<RatingRequest>()
            .WithTransaction();

        appointments.MapPost("/{id:guid}/survey", async (Guid id, SurveyRequest request, AppointmentActionsHandler handler, CancellationToken cancellationToken) =>
            (await handler.SurveyAsync(id, request, cancellationToken)).ToOk())
            .RequireAuthorization(Policies.Patient)
            .Validate<SurveyRequest>()
            .WithTransaction();
    }
}
