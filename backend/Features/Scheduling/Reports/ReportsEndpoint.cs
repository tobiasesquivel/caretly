namespace Clinica.Features.Scheduling.Reports;

internal static class ReportsEndpoint
{
    public static void Map(RouteGroupBuilder api) =>
        api.MapGet("/reports/{kind}", async (string kind, DateOnly? from, DateOnly? to, string? format, ReportsHandler handler, CancellationToken cancellationToken) =>
            await handler.RunAsync(kind, from, to, format == "xlsx", cancellationToken))
            .WithTags("Reports")
            .RequireAuthorization(Policies.Admin);
}
