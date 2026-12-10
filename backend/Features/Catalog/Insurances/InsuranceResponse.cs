namespace Clinica.Features.Catalog.Insurances;

internal sealed record InsuranceResponse(Guid Id, string Name, bool IsActive, int Version);
