using Clinica.Features.Catalog.Specialties;

namespace Clinica.Features.Catalog.Reports;

internal static class SpecialistsBySpecialtyEndpoint
{
    public static void Map(RouteGroupBuilder api) =>
        api.MapGet("/reports/specialists-by-specialty", async (string? format, SpecialtiesHandler handler, CancellationToken cancellationToken) =>
        {
            var specialties = await handler.ListAsync(includeInactive: false, cancellationToken);
            var points = specialties.Select(s => new ChartPoint(s.Name, s.SpecialistCount)).OrderByDescending(p => p.Value).ToList();
            return format == "xlsx"
                ? Excel.File("especialistas-por-especialidad", "Especialistas", ["Especialidad", "Especialistas"], points.Select(p => new object?[] { p.Label, p.Value }))
                : TypedResults.Ok(points);
        })
        .WithTags("Reports")
        .RequireAuthorization(Policies.Admin);
}
