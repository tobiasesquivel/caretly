using Clinica.Features.Catalog.Domain;

namespace Clinica.Features.Catalog.Specialties;

internal sealed class SpecialtyValidator : AbstractValidator<SpecialtyRequest>
{
    public SpecialtyValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(60);
        RuleFor(x => x.Description).MaximumLength(280);
        RuleFor(x => x.Icon).Must(Specialty.Icons.Contains).WithMessage("Unknown icon.");
        RuleFor(x => x.DefaultMinutes).InclusiveBetween(5, 240).Must(m => m % 5 == 0).WithMessage("Use steps of 5 minutes.");
    }
}
