using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Actions;

internal sealed record SurveyInput(int Overall, Punctuality Punctuality, IReadOnlyList<string> Highlights, int RecommendScore, string? Comment);
