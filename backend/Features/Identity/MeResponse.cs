using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;

namespace Clinica.Features.Identity;

internal sealed record MeResponse(
    Guid Id,
    string Email,
    Role Role,
    AccountStatus Status,
    string Language,
    string FirstName,
    string LastName,
    string FullName,
    string? AvatarUrl)
{
    public static MeResponse From(Account a) =>
        new(a.Id, a.Email, a.Role, a.Status, a.Language, a.FirstName, a.LastName, a.FullName, FileUrl.For(a.AvatarFileId));
}
