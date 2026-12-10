namespace Clinica.Features.Identity.Contracts;

public sealed record PersonSummary(
    Guid Id,
    Role Role,
    AccountStatus Status,
    string Email,
    string Language,
    string FirstName,
    string LastName,
    string FullName,
    string? AvatarUrl,
    string NationalId,
    DateOnly BirthDate,
    Guid? InsuranceId,
    string? InsuranceNumber,
    string? Bio);
