namespace Clinica.Features.Scheduling.RecordFields;

internal sealed class RecordFieldValidator : AbstractValidator<RecordFieldRequest>
{
    public RecordFieldValidator()
    {
        RuleFor(x => x.Label).NotEmpty().MaximumLength(60);
        RuleFor(x => x.Kind).IsInEnum();
        RuleFor(x => x.Unit).MaximumLength(16);
        RuleFor(x => x.Max).GreaterThan(x => x.Min).When(x => x.Min is not null && x.Max is not null).WithMessage("The maximum must be greater than the minimum.");
    }
}
