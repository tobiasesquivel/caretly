namespace Clinica.Features.Scheduling.Reports;

internal sealed record SurveyComment(DateTimeOffset At, string Comment, string SpecialistName, int Overall);
