namespace Clinica.Features.Scheduling.Schedules;

internal sealed record UpdateScheduleRequest(IReadOnlyList<WindowInput> Windows, IReadOnlyList<TimeOffInput> TimeOff, int Version);
