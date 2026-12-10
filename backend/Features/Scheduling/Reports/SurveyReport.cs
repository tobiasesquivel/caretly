namespace Clinica.Features.Scheduling.Reports;

internal sealed record SurveyReport(
    int Responses,
    double AverageOverall,
    double AverageRecommend,
    IReadOnlyList<ChartPoint> Overall,
    IReadOnlyList<ChartPoint> Punctuality,
    IReadOnlyList<ChartPoint> Highlights,
    IReadOnlyList<SurveyComment> Comments);
