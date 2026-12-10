using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Actions;

internal sealed class SurveyRequestValidator : AbstractValidator<SurveyRequest>
{
    public SurveyRequestValidator()
    {
        RuleFor(x => x.Survey).NotNull();
        RuleFor(x => x.Survey.Overall).InclusiveBetween(1, 5);
        RuleFor(x => x.Survey.Punctuality).IsInEnum();
        RuleFor(x => x.Survey.Highlights)
            .NotNull()
            .Must(h => h.All(SurveyAnswers.AllowedHighlights.Contains) && h.Distinct().Count() == h.Count)
            .WithMessage("Unknown option.");
        RuleFor(x => x.Survey.RecommendScore).InclusiveBetween(0, 10);
        RuleFor(x => x.Survey.Comment).MaximumLength(500);
    }
}
