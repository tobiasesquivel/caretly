using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Schedules;

internal sealed record ScheduleResponse(IReadOnlyList<AvailabilityWindow> Windows, IReadOnlyList<TimeOff> TimeOff, int Version)
{
    public static ScheduleResponse From(Schedule? schedule) =>
        schedule is null ? new ScheduleResponse([], [], 0) : new ScheduleResponse(schedule.Windows, schedule.TimeOff, schedule.Version);
}
