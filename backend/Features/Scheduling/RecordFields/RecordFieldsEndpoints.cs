using Clinica.Features.Scheduling.Domain;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.RecordFields;

internal static class RecordFieldsEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/record-fields").WithTags("Record fields");

        group.MapGet("/", async (bool? includeInactive, ICurrentUser user, SchedulingDbContext db, CancellationToken cancellationToken) =>
        {
            var all = includeInactive == true && user.Role == Role.Admin;
            return TypedResults.Ok(await db.RecordFields.AsNoTracking()
                .Where(f => all || f.IsActive)
                .OrderBy(f => f.Order)
                .ThenBy(f => f.Label)
                .ToListAsync(cancellationToken));
        })
        .RequireAuthorization();

        group.MapPost("/", async (RecordFieldRequest request, SchedulingDbContext db, CancellationToken cancellationToken) =>
        {
            var order = (await db.RecordFields.MaxAsync(f => (int?)f.Order, cancellationToken) ?? 0) + 1;
            var field = RecordField.Create(request.Label, request.Kind, request.Min, request.Max, request.Unit, order);
            db.RecordFields.Add(field);
            await db.SaveChangesAsync(cancellationToken);
            return TypedResults.Created($"/api/v1/record-fields/{field.Id}", field);
        })
        .RequireAuthorization(Policies.Admin)
        .Validate<RecordFieldRequest>()
        .WithTransaction()
        .WithIdempotency();

        group.MapPut("/{id:guid}", async (Guid id, RecordFieldRequest request, SchedulingDbContext db, CancellationToken cancellationToken) =>
        {
            var field = await db.RecordFields.FirstOrDefaultAsync(f => f.Id == id, cancellationToken);
            if (field is null)
            {
                return SchedulingErrors.RecordFieldNotFound.ToProblemList();
            }

            if (field.Version != request.Version)
            {
                return SchedulingErrors.RecordFieldConflict.ToProblemList();
            }

            field.Update(request.Label, request.Kind, request.Min, request.Max, request.Unit, request.IsActive, request.Order);
            await db.SaveChangesAsync(cancellationToken);
            return TypedResults.Ok(field);
        })
        .RequireAuthorization(Policies.Admin)
        .Validate<RecordFieldRequest>()
        .WithTransaction();
    }
}
