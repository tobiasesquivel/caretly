using Clinica.Features.Scheduling.Domain;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.Appointments;

internal sealed class AppointmentsHandler(SchedulingDbContext db, AppointmentReader reader, TimeProvider time)
{
    public async Task<Page<AppointmentResponse>> ListAsync(AppointmentsQuery query, CancellationToken cancellationToken)
    {
        var take = new PageQuery(query.Cursor, query.Limit).Take;
        var now = time.GetUtcNow();
        var source = db.Appointments.AsNoTracking().VisibleTo(reader.Viewer);

        if (Enum.TryParse<AppointmentStatus>(query.Status, ignoreCase: true, out var status))
        {
            source = source.Where(a => a.Status == status);
        }

        if (query.SpecialtyId is { } specialtyId)
        {
            source = source.Where(a => a.SpecialtyId == specialtyId);
        }

        if (query.SpecialistId is { } specialistId)
        {
            source = source.Where(a => a.SpecialistId == specialistId);
        }

        if (query.PatientId is { } patientId)
        {
            source = source.Where(a => a.PatientId == patientId);
        }

        if (SearchText.Pattern(query.Q) is { } pattern)
        {
            source = source.Where(a => EF.Functions.ILike(a.SearchText, pattern));
        }

        if (query.View == "upcoming")
        {
            source = source.Where(a => a.EndsAt >= now);
        }
        else if (query.View == "past")
        {
            source = source.Where(a => a.EndsAt < now);
        }

        var total = await source.CountAsync(cancellationToken);
        var after = Cursor.Decode<AppointmentsCursor>(query.Cursor);
        List<Appointment> rows;
        if (query.View == "upcoming")
        {
            if (after is not null)
            {
                source = source.Where(a => EF.Functions.GreaterThan(ValueTuple.Create(a.StartsAt, a.Id), ValueTuple.Create(after.StartsAt, after.Id)));
            }

            rows = await source.OrderBy(a => a.StartsAt).ThenBy(a => a.Id).Take(take + 1).ToListAsync(cancellationToken);
        }
        else
        {
            if (after is not null)
            {
                source = source.Where(a => EF.Functions.LessThan(ValueTuple.Create(a.StartsAt, a.Id), ValueTuple.Create(after.StartsAt, after.Id)));
            }

            rows = await source.OrderByDescending(a => a.StartsAt).ThenByDescending(a => a.Id).Take(take + 1).ToListAsync(cancellationToken);
        }

        var hasMore = rows.Count > take;
        var page = rows.Take(take).ToList();
        var items = await reader.ReadAsync(page, cancellationToken);
        return new Page<AppointmentResponse>(items, hasMore ? Cursor.Encode(new AppointmentsCursor(page[^1].StartsAt, page[^1].Id)) : null, total);
    }

    public async Task<ErrorOr<AppointmentResponse>> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var appointment = await db.Appointments.AsNoTracking().VisibleTo(reader.Viewer).FirstOrDefaultAsync(a => a.Id == id, cancellationToken);
        return appointment is null ? SchedulingErrors.NotFound : await reader.ReadAsync(appointment, cancellationToken);
    }

    public async Task<AppointmentSummaryResponse> SummaryAsync(CancellationToken cancellationToken)
    {
        var viewer = reader.Viewer;
        var now = time.GetUtcNow();
        var scope = db.Appointments.AsNoTracking().VisibleTo(viewer);
        var counts = await scope.GroupBy(a => a.Status).Select(g => new { g.Key, Count = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.Count, cancellationToken);
        var next = await scope
            .Where(a => a.EndsAt >= now && (a.Status == AppointmentStatus.Pending || a.Status == AppointmentStatus.Accepted))
            .OrderBy(a => a.StartsAt)
            .FirstOrDefaultAsync(cancellationToken);
        var needsAttention = viewer.Role switch
        {
            Role.Patient => await scope.CountAsync(a => a.Status == AppointmentStatus.Completed && a.Survey == null, cancellationToken),
            Role.Specialist => await scope.CountAsync(a => (a.Status == AppointmentStatus.Pending && a.EndsAt >= now) || (a.Status == AppointmentStatus.Accepted && a.StartsAt <= now), cancellationToken),
            _ => await scope.CountAsync(a => a.Status == AppointmentStatus.Pending && a.EndsAt >= now, cancellationToken),
        };

        return new AppointmentSummaryResponse(
            new StatusCounts(
                counts.GetValueOrDefault(AppointmentStatus.Pending),
                counts.GetValueOrDefault(AppointmentStatus.Accepted),
                counts.GetValueOrDefault(AppointmentStatus.Completed),
                counts.GetValueOrDefault(AppointmentStatus.Cancelled),
                counts.GetValueOrDefault(AppointmentStatus.Rejected),
                counts.GetValueOrDefault(AppointmentStatus.NoShow)),
            next is null ? null : await reader.ReadAsync(next, cancellationToken),
            needsAttention);
    }
}
