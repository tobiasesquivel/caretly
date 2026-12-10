namespace Clinica.Features.Identity.Domain;

internal sealed record NewAccount(
    Role Role,
    string Email,
    string FirstName,
    string LastName,
    string NationalId,
    DateOnly BirthDate,
    string Language,
    string? Phone = null,
    Guid? AvatarFileId = null,
    Guid? SecondImageFileId = null,
    Guid? InsuranceId = null,
    string? InsuranceNumber = null,
    string? Bio = null,
    Guid? Id = null);
