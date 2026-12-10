namespace Clinica.Features.Scheduling.Actions;

internal sealed class CompleteRequestValidator : AbstractValidator<CompleteRequest>
{
    public CompleteRequestValidator()
    {
        RuleFor(x => x.Review).NotEmpty().MinimumLength(10).MaximumLength(4000);
    }
}
