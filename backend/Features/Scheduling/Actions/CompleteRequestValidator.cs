namespace Clinica.Features.Scheduling.Actions;

internal sealed class CompleteRequestValidator : AbstractValidator<CompleteRequest>
{
    public CompleteRequestValidator()
    {
        RuleFor(x => x.Review).NotEmpty().MinimumLength(10).MaximumLength(4000);
        RuleFor(x => x.Record).NotNull();
        RuleFor(x => x.Record.HeightCm).InclusiveBetween(30, 250);
        RuleFor(x => x.Record.WeightKg).InclusiveBetween(1, 400);
        RuleFor(x => x.Record.TemperatureC).InclusiveBetween(30, 45);
        RuleFor(x => x.Record.BloodPressure).NotEmpty().Matches("^[0-9]{2,3}/[0-9]{2,3}$").WithMessage("Use the format 120/80.");
        RuleFor(x => x.Record.Extras)
            .Must(e => e is null || (e.Count <= 3 && e.Select(i => i.Key.Trim().ToLowerInvariant()).Distinct().Count() == e.Count))
            .WithMessage("Up to 3 extra data, each with a different name.");
        RuleForEach(x => x.Record.Extras).ChildRules(extra =>
        {
            extra.RuleFor(e => e.Key).NotEmpty().MaximumLength(40);
            extra.RuleFor(e => e.Value).NotEmpty().MaximumLength(100);
        });
    }
}
