namespace Clinica.Features.Catalog.Insurances;

internal sealed record InsuranceRequest(string Name, bool IsActive = true, int Version = 0);
