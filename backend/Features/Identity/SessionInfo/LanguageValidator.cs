namespace Clinica.Features.Identity.SessionInfo;

internal sealed class LanguageValidator : AbstractValidator<LanguageRequest>
{
    private static readonly string[] Languages = ["es", "en", "pt"];

    public LanguageValidator() =>
        RuleFor(x => x.Language).Must(Languages.Contains).WithMessage("Language must be es, en or pt.");
}
