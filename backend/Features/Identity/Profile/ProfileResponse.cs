using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Identity.Contracts;

namespace Clinica.Features.Identity.Profile;

internal sealed record ProfileResponse(
    Guid Id,
    Role Role,
    AccountStatus Status,
    string Email,
    string FirstName,
    string LastName,
    string FullName,
    string NationalId,
    DateOnly BirthDate,
    int Age,
    string? Phone,
    string? AvatarUrl,
    string? SecondImageUrl,
    InsuranceRef? Insurance,
    string? InsuranceNumber,
    string? Bio,
    IReadOnlyList<OfferingInfo> Specialties,
    DateTimeOffset CreatedAt,
    DateTimeOffset? LastLoginAt,
    int Version);
