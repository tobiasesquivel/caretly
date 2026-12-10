namespace Clinica.Features.Catalog.Insurances;

internal sealed class InsuranceValidator : AbstractValidator<InsuranceRequest>
{
    public InsuranceValidator() => RuleFor(x => x.Name).NotEmpty().MaximumLength(60);
}
