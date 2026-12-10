namespace Clinica.Features.Catalog.Specialties;

internal sealed record SpecialtyResponse(
    Guid Id,
    string Name,
    string? Description,
    string Icon,
    int DefaultMinutes,
    bool IsActive,
    int SpecialistCount,
    int Version);
