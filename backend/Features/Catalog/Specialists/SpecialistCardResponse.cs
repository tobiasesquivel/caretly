using Clinica.Features.Catalog.Contracts;

namespace Clinica.Features.Catalog.Specialists;

internal sealed record SpecialistCardResponse(Guid Id, string FullName, string? AvatarUrl, string? Bio, IReadOnlyList<OfferingInfo> Specialties);
