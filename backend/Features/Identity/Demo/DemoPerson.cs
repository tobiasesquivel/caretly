namespace Clinica.Features.Identity.Demo;

internal sealed record DemoPerson(
    string Email,
    Role Role,
    string FirstName,
    string LastName,
    string NationalId,
    DateOnly BirthDate,
    bool QuickAccess,
    string[] Specialties,
    string? Bio = null,
    bool PendingApproval = false);
