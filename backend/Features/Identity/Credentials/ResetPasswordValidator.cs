using Clinica.Features.Identity.Access;

namespace Clinica.Features.Identity.Credentials;

internal sealed class ResetPasswordValidator : AbstractValidator<ResetPasswordRequest>
{
    public ResetPasswordValidator()
    {
        RuleFor(x => x.Email).NotEmpty().MaximumLength(254);
        RuleFor(x => x.Code).NotEmpty().Matches("^[0-9]{6}$").WithMessage("The code has 6 digits.");
        RuleFor(x => x.NewPassword).StrongPassword();
    }
}
