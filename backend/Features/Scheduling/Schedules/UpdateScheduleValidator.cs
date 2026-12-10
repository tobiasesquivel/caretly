namespace Clinica.Features.Scheduling.Schedules;

internal sealed class UpdateScheduleValidator : AbstractValidator<UpdateScheduleRequest>
{
    public UpdateScheduleValidator()
    {
        RuleFor(x => x.Windows).NotNull().Must(w => w.Count <= 60).WithMessage("Too many time ranges.");
        RuleForEach(x => x.Windows).ChildRules(window =>
        {
            window.RuleFor(w => w.Day).InclusiveBetween(0, 6);
            window.RuleFor(w => w.Ends).GreaterThan(w => w.Starts).WithMessage("The end must be after the start.");
        });
        RuleFor(x => x.TimeOff).NotNull().Must(t => t.Count <= 50).WithMessage("Too many absences.");
        RuleForEach(x => x.TimeOff).ChildRules(off =>
        {
            off.RuleFor(t => t.To).GreaterThanOrEqualTo(t => t.From).WithMessage("The end date must be on or after the start date.");
            off.RuleFor(t => t.Note).MaximumLength(100);
        });
    }
}
