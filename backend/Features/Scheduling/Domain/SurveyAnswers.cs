namespace Clinica.Features.Scheduling.Domain;

internal sealed record SurveyAnswers(
    int Overall,
    Punctuality Punctuality,
    IReadOnlyList<string> Highlights,
    int RecommendScore,
    string? Comment,
    DateTimeOffset At)
{
    public static readonly string[] AllowedHighlights = ["kindness", "clarity", "cleanliness", "facilities", "punctuality"];
}
