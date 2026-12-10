namespace Clinica.Features.Catalog.Domain;

internal sealed class SpecialistOffering
{
    private SpecialistOffering()
    {
    }

    public Guid SpecialistId { get; private set; }

    public Guid SpecialtyId { get; private set; }

    public int Minutes { get; set; }

    public static SpecialistOffering Create(Guid specialistId, Guid specialtyId, int minutes) => new()
    {
        SpecialistId = specialistId,
        SpecialtyId = specialtyId,
        Minutes = minutes,
    };
}
