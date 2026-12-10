using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Slots;

internal sealed record SlotsResponse(Guid SpecialistId, Guid SpecialtyId, int Minutes, IReadOnlyList<SlotDay> Days);
