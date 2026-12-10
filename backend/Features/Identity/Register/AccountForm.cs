namespace Clinica.Features.Identity.Register;

internal sealed class AccountForm
{
    public string Role { get; set; } = string.Empty;

    public string FirstName { get; set; } = string.Empty;

    public string LastName { get; set; } = string.Empty;

    public string NationalId { get; set; } = string.Empty;

    public DateOnly BirthDate { get; set; }

    public string Email { get; set; } = string.Empty;

    public string Password { get; set; } = string.Empty;

    public string? Language { get; set; }

    public string? Phone { get; set; }

    public Guid? InsuranceId { get; set; }

    public string? InsuranceNumber { get; set; }

    public string? Specialties { get; set; }

    public string? Bio { get; set; }

    public string? CaptchaToken { get; set; }

    public string? CaptchaAnswer { get; set; }

    public IFormFile? Avatar { get; set; }

    public IFormFile? SecondImage { get; set; }
}
