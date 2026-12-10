namespace Clinica.Features.Identity.Profile;

internal sealed class UpdateProfileValidator : AbstractValidator<UpdateProfileRequest>
{
    public UpdateProfileValidator(TimeProvider time)
    {
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(60);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(60);
        RuleFor(x => x.Phone).MaximumLength(40);
        RuleFor(x => x.BirthDate)
            .Must(d => d <= DateOnly.FromDateTime(time.GetUtcNow().UtcDateTime) && d >= new DateOnly(1900, 1, 1))
            .WithMessage("Enter a valid birth date.");
        RuleFor(x => x.InsuranceNumber).MaximumLength(40);
        RuleFor(x => x.Bio).MaximumLength(500);
    }
}
