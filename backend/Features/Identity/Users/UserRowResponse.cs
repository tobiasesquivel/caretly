using Clinica.Features.Identity.Contracts;

namespace Clinica.Features.Identity.Users;

internal sealed record UserRowResponse(
    Guid Id,
    Role Role,
    AccountStatus Status,
    string FullName,
    string Email,
    string NationalId,
    string? AvatarUrl,
    DateTimeOffset CreatedAt,
    DateTimeOffset? LastLoginAt,
    IReadOnlyList<string> Specialties,
    string? Insurance);
