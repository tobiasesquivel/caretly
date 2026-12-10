namespace Clinica.Features.Identity.Verification;

internal sealed class EmailOnlyRequestValidator : AbstractValidator<EmailOnlyRequest>
{
    public EmailOnlyRequestValidator() => RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(254);
}
