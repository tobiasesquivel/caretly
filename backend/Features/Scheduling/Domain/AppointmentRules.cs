namespace Clinica.Features.Scheduling.Domain;

internal static class AppointmentRules
{
    public static readonly TimeSpan CheckInLead = TimeSpan.FromHours(2);

    private static readonly AppointmentAction[] Actions = Enum.GetValues<AppointmentAction>();

    public static bool CanSee(Appointment a, Viewer viewer) =>
        viewer.Role == Role.Admin || a.PatientId == viewer.Id || a.SpecialistId == viewer.Id;

    public static IReadOnlyList<AppointmentAction> Allowed(Appointment a, Viewer viewer, DateTimeOffset now, int cancellationNoticeHours) =>
        [.. Actions.Where(action => !Check(action, a, viewer, now, cancellationNoticeHours).IsError)];

    public static ErrorOr<Success> Check(AppointmentAction action, Appointment a, Viewer viewer, DateTimeOffset now, int cancellationNoticeHours)
    {
        var isPatient = viewer.Role == Role.Patient && a.PatientId == viewer.Id;
        var isSpecialist = viewer.Role == Role.Specialist && a.SpecialistId == viewer.Id;
        var isAdmin = viewer.Role == Role.Admin;
        var open = a.Status is AppointmentStatus.Pending or AppointmentStatus.Accepted;
        var isStaff = isAdmin || isSpecialist;

        return action switch
        {
            AppointmentAction.Accept when isSpecialist && a.Status == AppointmentStatus.Pending && a.EndsAt > now => Result.Success,
            AppointmentAction.Reject when isSpecialist && a.Status == AppointmentStatus.Pending => Result.Success,
            AppointmentAction.Cancel when isAdmin && open => Result.Success,
            AppointmentAction.Cancel when isSpecialist && open && a.StartsAt > now => Result.Success,
            AppointmentAction.Cancel when isPatient && open && a.StartsAt - now >= TimeSpan.FromHours(cancellationNoticeHours) => Result.Success,
            AppointmentAction.Cancel when isPatient && open => SchedulingErrors.TooLateToCancel,
            AppointmentAction.Complete when isSpecialist && a.Status == AppointmentStatus.Accepted && now >= a.StartsAt => Result.Success,
            AppointmentAction.Complete when isSpecialist && a.Status == AppointmentStatus.Accepted => SchedulingErrors.NotStartedYet,
            AppointmentAction.Rate when isPatient && a.Status == AppointmentStatus.Completed && a.Rating is null => Result.Success,
            AppointmentAction.Survey when isPatient && a.Status == AppointmentStatus.Completed && a.Review is not null && a.Survey is null => Result.Success,
            AppointmentAction.Confirm when isPatient && open && a.ConfirmedAt is null && a.StartsAt > now => Result.Success,
            AppointmentAction.CheckIn when isStaff && open && a.ArrivedAt is null && now >= a.StartsAt - CheckInLead && now <= a.EndsAt + CheckInLead => Result.Success,
            AppointmentAction.NoShow when isStaff && open && a.ArrivedAt is null && now >= a.StartsAt => Result.Success,
            AppointmentAction.ViewReview when CanSee(a, viewer) && (a.Review is not null || a.Cancellation is not null || a.Rejection is not null) => Result.Success,
            _ => SchedulingErrors.ActionNotAllowed,
        };
    }
}
