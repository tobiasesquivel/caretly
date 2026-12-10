namespace Clinica.Features.Catalog.Specialists;

internal sealed record OfferingItem(Guid? SpecialtyId, string? Name, int? Minutes);
