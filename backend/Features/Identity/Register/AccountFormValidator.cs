using System.Text.Json;
using Clinica.Features.Identity.Access;

namespace Clinica.Features.Identity.Register;

internal sealed class AccountFormValidator : AbstractValidator<AccountForm>
{
    private static readonly string[] Roles = ["patient", "specialist", "admin"];
    private static readonly string[] Languages = ["es", "en", "pt"];

    public AccountFormValidator(TimeProvider time)
    {
        RuleFor(x => x.Role).Must(Roles.Contains).WithMessage("Choose patient, specialist or admin.");
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(60);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(60);
        RuleFor(x => x.NationalId).NotEmpty().Matches("^[0-9]{7,9}$").WithMessage("Use 7 to 9 digits, without dots.");
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(254);
        RuleFor(x => x.Password).StrongPassword();
        RuleFor(x => x.Language).Must(l => l is null || Languages.Contains(l)).WithMessage("Language must be es, en or pt.");
        RuleFor(x => x.Phone).MaximumLength(40);
        RuleFor(x => x.BirthDate)
            .Must(d => d <= DateOnly.FromDateTime(time.GetUtcNow().UtcDateTime) && d >= new DateOnly(1900, 1, 1))
            .WithMessage("Enter a valid birth date.");
        RuleFor(x => x.InsuranceId).NotNull().When(x => x.Role == "patient").WithMessage("Choose a health insurance.");
        RuleFor(x => x.InsuranceNumber).MaximumLength(40);
        RuleFor(x => x.Bio).MaximumLength(500);
        RuleFor(x => x.Specialties)
            .Must(BeValidSpecialties)
            .When(x => x.Role == "specialist")
            .WithMessage("Choose at least one specialty.");
        RuleFor(x => x.Avatar).NotNull().When(x => x.Role != "admin").WithMessage("Add a profile photo.");
        RuleFor(x => x.SecondImage).NotNull().When(x => x.Role == "patient").WithMessage("Add a second photo.");
    }

    public static IReadOnlyList<SpecialtyChoice> ParseSpecialties(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return [];
        }

        try
        {
            return JsonSerializer.Deserialize<List<SpecialtyChoice>>(json, JsonSerializerOptions.Web) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }

    private static bool BeValidSpecialties(string? json)
    {
        var items = ParseSpecialties(json);
        return items.Count is > 0 and <= 8 && items.All(i => i.SpecialtyId is not null || !string.IsNullOrWhiteSpace(i.Name) && i.Name.Trim().Length <= 60);
    }
}
