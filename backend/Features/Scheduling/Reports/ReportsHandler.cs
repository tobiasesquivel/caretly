using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Scheduling.Domain;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.Reports;

internal sealed class ReportsHandler(SchedulingDbContext db, IClinicModule clinic, TimeProvider time)
{
    public async Task<IResult> RunAsync(string kind, DateOnly? from, DateOnly? to, bool excel, CancellationToken cancellationToken)
    {
        var rules = await clinic.GetRulesAsync(cancellationToken);
        var last = to ?? rules.Today(time);
        var first = from ?? last.AddDays(-29);
        if (first > last)
        {
            (first, last) = (last, first);
        }

        var start = rules.ToInstant(first, TimeOnly.MinValue);
        var end = rules.ToInstant(last.AddDays(1), TimeOnly.MinValue);
        var inRange = db.Appointments.AsNoTracking().Where(a => a.StartsAt >= start && a.StartsAt < end);
        var name = $"{kind}-{first:yyyyMMdd}-{last:yyyyMMdd}";

        switch (kind)
        {
            case "appointments-by-specialty":
                return Points(await inRange.GroupBy(a => a.SpecialtyName).Select(g => new ChartPoint(g.Key, g.Count())).ToListAsync(cancellationToken), excel, name, "Especialidad");
            case "appointments-by-status":
                var byStatus = await inRange.GroupBy(a => a.Status).Select(g => new { g.Key, Count = g.Count() }).ToListAsync(cancellationToken);
                return Points([.. byStatus.Select(x => new ChartPoint(System.Text.Json.JsonNamingPolicy.CamelCase.ConvertName(x.Key.ToString()), x.Count))], excel, name, "Estado");
            case "requested-by-specialist":
                var created = db.Appointments.AsNoTracking().Where(a => a.CreatedAt >= start && a.CreatedAt < end);
                return Points(await created.GroupBy(a => a.SpecialistName).Select(g => new ChartPoint(g.Key, g.Count())).ToListAsync(cancellationToken), excel, name, "Especialista");
            case "completed-by-specialist":
                return Points(await inRange.Where(a => a.Status == AppointmentStatus.Completed).GroupBy(a => a.SpecialistName).Select(g => new ChartPoint(g.Key, g.Count())).ToListAsync(cancellationToken), excel, name, "Especialista");
            case "patients-by-specialty":
                return Points(await inRange.Where(a => a.Status != AppointmentStatus.Cancelled && a.Status != AppointmentStatus.Rejected)
                    .GroupBy(a => a.SpecialtyName)
                    .Select(g => new ChartPoint(g.Key, g.Select(a => a.PatientId).Distinct().Count()))
                    .ToListAsync(cancellationToken), excel, name, "Especialidad");
            case "appointments-by-day":
                return Days(await inRange.Select(a => a.StartsAt).ToListAsync(cancellationToken), rules, first, last, excel, name);
            case "visits":
                return Days(await inRange.Where(a => a.Status == AppointmentStatus.Completed).Select(a => a.StartsAt).ToListAsync(cancellationToken), rules, first, last, excel, name);
            case "survey":
                return await SurveyAsync(inRange, rules, excel, name, cancellationToken);
            default:
                return SchedulingErrors.UnknownReport.ToProblemList();
        }
    }

    private static IResult Points(List<ChartPoint> points, bool excel, string name, string label)
    {
        var ordered = points.OrderByDescending(p => p.Value).ThenBy(p => p.Label, StringComparer.CurrentCulture).ToList();
        return excel
            ? Excel.File(name, "Informe", [label, "Cantidad"], ordered.Select(p => new object?[] { p.Label, p.Value }))
            : TypedResults.Ok(ordered);
    }

    private static IResult Days(List<DateTimeOffset> instants, ClinicRules rules, DateOnly first, DateOnly last, bool excel, string name)
    {
        var counts = instants.GroupBy(i => DateOnly.FromDateTime(rules.ToLocal(i))).ToDictionary(g => g.Key, g => g.Count());
        var points = new List<DatePoint>();
        for (var day = first; day <= last; day = day.AddDays(1))
        {
            points.Add(new DatePoint(day, counts.GetValueOrDefault(day)));
        }

        return excel
            ? Excel.File(name, "Informe", ["Fecha", "Cantidad"], points.Select(p => new object?[] { p.Date, p.Value }))
            : TypedResults.Ok(points);
    }

    private static async Task<IResult> SurveyAsync(IQueryable<Appointment> inRange, ClinicRules rules, bool excel, string name, CancellationToken cancellationToken)
    {
        var rows = await inRange.Where(a => a.Survey != null).Select(a => new { a.Survey, a.SpecialistName }).ToListAsync(cancellationToken);
        var surveys = rows.Select(r => (Survey: r.Survey!, r.SpecialistName)).ToList();
        if (excel)
        {
            return Excel.File(
                name,
                "Encuestas",
                ["Fecha", "Especialista", "General (1-5)", "Puntualidad", "Destacado", "Recomendaría (0-10)", "Comentario"],
                surveys.OrderByDescending(s => s.Survey.At).Select(s => new object?[]
                {
                    rules.ToLocal(s.Survey.At), s.SpecialistName, s.Survey.Overall, s.Survey.Punctuality.ToString(),
                    string.Join(", ", s.Survey.Highlights), s.Survey.RecommendScore, s.Survey.Comment,
                }));
        }

        var count = surveys.Count;
        return TypedResults.Ok(new SurveyReport(
            count,
            count == 0 ? 0 : Math.Round(surveys.Average(s => s.Survey.Overall), 2),
            count == 0 ? 0 : Math.Round(surveys.Average(s => s.Survey.RecommendScore), 2),
            [.. Enumerable.Range(1, 5).Select(stars => new ChartPoint(stars.ToString(System.Globalization.CultureInfo.InvariantCulture), surveys.Count(s => s.Survey.Overall == stars)))],
            [.. Enum.GetValues<Punctuality>().Select(p => new ChartPoint(System.Text.Json.JsonNamingPolicy.CamelCase.ConvertName(p.ToString()), surveys.Count(s => s.Survey.Punctuality == p)))],
            [.. SurveyAnswers.AllowedHighlights.Select(h => new ChartPoint(h, surveys.Count(s => s.Survey.Highlights.Contains(h))))],
            [
                .. surveys
                    .Where(s => s.Survey.Comment is not null)
                    .OrderByDescending(s => s.Survey.At)
                    .Take(20)
                    .Select(s => new SurveyComment(s.Survey.At, s.Survey.Comment!, s.SpecialistName, s.Survey.Overall)),
            ]));
    }
}
