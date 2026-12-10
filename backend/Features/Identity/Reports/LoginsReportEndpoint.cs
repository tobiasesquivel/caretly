using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Identity.Persistence;

namespace Clinica.Features.Identity.Reports;

internal static class LoginsReportEndpoint
{
    public static void Map(RouteGroupBuilder api) =>
        api.MapGet("/reports/logins", async ([AsParameters] LoginsQuery query, IdentityDbContext db, IClinicModule clinic, TimeProvider time, CancellationToken cancellationToken) =>
        {
            var rules = await clinic.GetRulesAsync(cancellationToken);
            var to = query.To ?? rules.Today(time);
            var from = query.From ?? to.AddDays(-29);
            var start = rules.ToInstant(from, TimeOnly.MinValue);
            var end = rules.ToInstant(to.AddDays(1), TimeOnly.MinValue);
            var source = db.LoginEvents.AsNoTracking().Where(e => e.OccurredAt >= start && e.OccurredAt < end);

            if (query.Format == "xlsx")
            {
                var all = await source.OrderByDescending(e => e.OccurredAt).Take(50_000).ToListAsync(cancellationToken);
                return Excel.File(
                    "ingresos",
                    "Ingresos",
                    ["Fecha y hora", "Email", "Nombre", "Rol", "Resultado", "IP", "Navegador"],
                    all.Select(e => new object?[]
                    {
                        rules.ToLocal(e.OccurredAt), e.Email, e.FullName, e.Role?.ToString(),
                        e.Succeeded ? "OK" : e.FailureCode, e.IpAddress, e.UserAgent,
                    }));
            }

            var take = new PageQuery(query.Cursor, query.Limit).Take;
            var total = await source.CountAsync(cancellationToken);
            if (Cursor.Decode<LoginsCursor>(query.Cursor) is { } after)
            {
                source = source.Where(e => EF.Functions.LessThan(ValueTuple.Create(e.OccurredAt, e.Id), ValueTuple.Create(after.OccurredAt, after.Id)));
            }

            var rows = await source
                .OrderByDescending(e => e.OccurredAt)
                .ThenByDescending(e => e.Id)
                .Take(take + 1)
                .Select(e => new LoginEventResponse(e.Id, e.OccurredAt, e.Email, e.FullName, e.Role, e.Succeeded, e.FailureCode, e.IpAddress, e.UserAgent))
                .ToListAsync(cancellationToken);
            return TypedResults.Ok(Cursor.ToPage(rows, take, total, r => new LoginsCursor(r.OccurredAt, r.Id)));
        })
        .WithTags("Reports")
        .RequireAuthorization(Policies.Admin);
}
