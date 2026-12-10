namespace Clinica.Features.Catalog.Contracts;

public sealed record OfferingInfo(Guid SpecialtyId, string Name, string Icon, int Minutes);
