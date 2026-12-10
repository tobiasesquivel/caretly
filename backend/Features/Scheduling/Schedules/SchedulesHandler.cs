using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Scheduling.Domain;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.Schedules;

internal sealed class SchedulesHandler(SchedulingDbContext db, ICatalogModule catalog, IClinicModule clinic, ICurrentUser user)
{
    public async Task<ScheduleResponse> GetMineAsync(CancellationToken cancellationToken) =>
        ScheduleResponse.From(await db.Schedules.AsNoTracking().FirstOrDefaultAsync(s => s.SpecialistId == user.Id, cancellationToken));

    public async Task<ErrorOr<ScheduleResponse>> UpdateMineAsync(UpdateScheduleRequest request, CancellationToken cancellationToken)
    {
        var schedule = await db.Schedules.FirstOrDefaultAsync(s => s.SpecialistId == user.Id, cancellationToken);
        if ((schedule?.Version ?? 0) != request.Version)
        {
            return SchedulingErrors.ScheduleConflict;
        }

        var rules = await clinic.GetRulesAsync(cancellationToken);
        var offerings = (await catalog.GetOfferingsAsync([user.Id], cancellationToken)).GetValueOrDefault(user.Id) ?? [];
        var minutes = offerings.ToDictionary(o => o.SpecialtyId, o => o.Minutes);

        foreach (var window in request.Windows)
        {
            var hours = rules.OpeningHours.First(d => d.Day == window.Day);
            if (!hours.IsOpen || window.Starts < hours.Opens || window.Ends > hours.Closes)
            {
                return SchedulingErrors.OutsideOpeningHours;
            }

            if (!minutes.TryGetValue(window.SpecialtyId, out var length))
            {
                return SchedulingErrors.SpecialtyNotOfferedInSchedule;
            }

            if ((window.Ends - window.Starts).TotalMinutes < length)
            {
                return SchedulingErrors.WindowTooShort;
            }
        }

        foreach (var day in request.Windows.GroupBy(w => w.Day))
        {
            var ordered = day.OrderBy(w => w.Starts).ToList();
            for (var i = 1; i < ordered.Count; i++)
            {
                if (ordered[i].Starts < ordered[i - 1].Ends)
                {
                    return SchedulingErrors.Overlap;
                }
            }
        }

        if (schedule is null)
        {
            schedule = Schedule.Create(user.Id);
            db.Schedules.Add(schedule);
        }

        schedule.Replace(
            [.. request.Windows.Select(w => new AvailabilityWindow(Guid.CreateVersion7(), w.Day, w.Starts, w.Ends, w.SpecialtyId))],
            [.. request.TimeOff.Select(t => new TimeOff(Guid.CreateVersion7(), t.From, t.To, string.IsNullOrWhiteSpace(t.Note) ? null : t.Note.Trim()))]);
        await db.SaveChangesAsync(cancellationToken);
        return ScheduleResponse.From(schedule);
    }
}
