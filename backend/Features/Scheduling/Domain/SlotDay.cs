namespace Clinica.Features.Scheduling.Domain;

internal sealed record SlotDay(DateOnly Date, IReadOnlyList<Slot> Slots);
