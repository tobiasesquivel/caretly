namespace Clinica.Features.Catalog.Contracts;

public sealed record OfferingInput(Guid? SpecialtyId, string? NewName, int? Minutes);
