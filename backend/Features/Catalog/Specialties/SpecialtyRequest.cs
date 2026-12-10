namespace Clinica.Features.Catalog.Specialties;

internal sealed record SpecialtyRequest(string Name, string? Description, string Icon, int DefaultMinutes, bool IsActive = true, int Version = 0);
