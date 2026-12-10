namespace Clinica.Features.Identity.Verification;

internal sealed class CodeRequestValidator : AbstractValidator<CodeRequest>
{
    public CodeRequestValidator()
    {
        RuleFor(x => x.Email).NotEmpty().MaximumLength(254);
        RuleFor(x => x.Code).NotEmpty().Matches("^[0-9]{6}$").WithMessage("The code has 6 digits.");
    }
}
