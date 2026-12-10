namespace Clinica.Features.Catalog.Specialists;

internal sealed record UpdateMyOfferingsRequest(IReadOnlyList<OfferingItem> Items);
