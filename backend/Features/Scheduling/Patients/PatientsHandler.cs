using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Scheduling.Appointments;
using Clinica.Features.Scheduling.Domain;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.Patients;

internal sealed class PatientsHandler(SchedulingDbContext db, IIdentityModule identity, ICatalogModule catalog, ICurrentUser user)
{
    public async Task<Page<PatientSummaryResponse>> ListAsync(string? q, string? cursor, int? limit, CancellationToken cancellationToken)
    {
        var take = new PageQuery(cursor, limit).Take;
        var source = db.Appointments.AsNoTracking().Where(a => a.SpecialistId == user.Id && a.Status == AppointmentStatus.Completed);
        if (SearchText.Pattern(q) is { } pattern)
        {
            source = source.Where(a => EF.Functions.ILike(a.SearchText, pattern));
        }

        var grouped = source
            .GroupBy(a => a.PatientId)
            .Select(g => new { PatientId = g.Key, Visits = g.Count(), LastVisitAt = g.Max(a => a.StartsAt), Name = g.Max(a => a.PatientName) });
        var total = await grouped.CountAsync(cancellationToken);
        if (Cursor.Decode<PatientsCursor>(cursor) is { } after)
        {
            grouped = grouped.Where(x => EF.Functions.LessThan(ValueTuple.Create(x.LastVisitAt, x.PatientId), ValueTuple.Create(after.LastVisitAt, after.Id)));
        }

        var rows = await grouped.OrderByDescending(x => x.LastVisitAt).ThenByDescending(x => x.PatientId).Take(take + 1).ToListAsync(cancellationToken);
        var hasMore = rows.Count > take;
        rows = [.. rows.Take(take)];
        var ids = rows.Select(r => r.PatientId).ToList();
        var recent = await db.Appointments.AsNoTracking()
            .Where(a => a.SpecialistId == user.Id && a.Status == AppointmentStatus.Completed && ids.Contains(a.PatientId))
            .OrderByDescending(a => a.StartsAt)
            .Select(a => new { a.PatientId, Visit = new RecentVisit(a.Id, a.StartsAt, a.SpecialtyName) })
            .ToListAsync(cancellationToken);
        var people = await identity.GetPeopleAsync(ids, cancellationToken);
        var items = rows.Select(r => new PatientSummaryResponse(
            r.PatientId,
            people.GetValueOrDefault(r.PatientId)?.FullName ?? r.Name ?? string.Empty,
            people.GetValueOrDefault(r.PatientId)?.AvatarUrl,
            r.Visits,
            r.LastVisitAt,
            [.. recent.Where(x => x.PatientId == r.PatientId).Take(3).Select(x => x.Visit)])).ToList();
        return new Page<PatientSummaryResponse>(items, hasMore ? Cursor.Encode(new PatientsCursor(rows[^1].LastVisitAt, rows[^1].PatientId)) : null, total);
    }

    public async Task<ErrorOr<ClinicalHistoryResponse>> HistoryAsync(Guid patientId, CancellationToken cancellationToken)
    {
        if (user.Role == Role.Patient && patientId != user.Id)
        {
            return SchedulingErrors.HistoryForbidden;
        }

        if (user.Role == Role.Specialist
            && !await db.Appointments.AnyAsync(a => a.PatientId == patientId && a.SpecialistId == user.Id && a.Status == AppointmentStatus.Completed, cancellationToken))
        {
            return SchedulingErrors.HistoryForbidden;
        }

        var people = await identity.GetPeopleAsync([patientId], cancellationToken);
        if (!people.TryGetValue(patientId, out var patient) || patient.Role != Role.Patient)
        {
            return SchedulingErrors.NotFound;
        }

        var insurance = patient.InsuranceId is { } insuranceId
            ? (await catalog.GetInsuranceNamesAsync([insuranceId], cancellationToken)).GetValueOrDefault(insuranceId)
            : null;
        var entries = await db.Appointments.AsNoTracking()
            .Where(a => a.PatientId == patientId && a.Status == AppointmentStatus.Completed)
            .OrderByDescending(a => a.StartsAt)
            .ToListAsync(cancellationToken);
        return new ClinicalHistoryResponse(
            new HistoryPatient(patient.Id, patient.FullName, patient.AvatarUrl, patient.NationalId, patient.BirthDate, insurance, patient.InsuranceNumber),
            [
                .. entries.Select(a => new HistoryEntry(
                    a.Id,
                    a.StartsAt,
                    new SpecialtyRef(a.SpecialtyId, a.SpecialtyName, a.SpecialtyIcon),
                    new PersonRef(a.SpecialistId, a.SpecialistName, null),
                    a.Review,
                    RecordResponse.From(a.Record))),
            ]);
    }
}
