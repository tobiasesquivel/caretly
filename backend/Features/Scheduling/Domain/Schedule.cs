namespace Clinica.Features.Scheduling.Domain;

internal sealed class Schedule : IVersioned
{
    private Schedule()
    {
    }

    public Guid SpecialistId { get; private set; }

    public IReadOnlyList<AvailabilityWindow> Windows { get; private set; } = [];

    public IReadOnlyList<TimeOff> TimeOff { get; private set; } = [];

    public int Version { get; private set; }

    public static Schedule Create(Guid specialistId) => new() { SpecialistId = specialistId };

    public void Replace(IReadOnlyList<AvailabilityWindow> windows, IReadOnlyList<TimeOff> timeOff)
    {
        Windows = [.. windows.OrderBy(w => w.Day).ThenBy(w => w.Starts)];
        TimeOff = [.. timeOff.OrderBy(t => t.From)];
    }

    public bool IsOff(DateOnly date) => TimeOff.Any(t => t.From <= date && date <= t.To);
}
