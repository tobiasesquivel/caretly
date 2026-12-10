namespace Clinica.Features.Identity.Profile;

internal sealed record UpdateProfileRequest(
    string FirstName,
    string LastName,
    string? Phone,
    DateOnly BirthDate,
    Guid? InsuranceId,
    string? InsuranceNumber,
    string? Bio,
    int Version);
