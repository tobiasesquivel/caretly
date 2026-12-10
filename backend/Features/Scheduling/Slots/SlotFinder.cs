using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Scheduling.Domain;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.Slots;

internal sealed class SlotFinder(SchedulingDbContext db, ICatalogModule catalog, IClinicModule clinic, TimeProvider time)
{
    public async Task<ErrorOr<SlotsResponse>> FindAsync(Guid specialistId, Guid specialtyId, Guid? patientId, CancellationToken cancellationToken)
    {
        var offering = await catalog.GetOfferingAsync(specialistId, specialtyId, cancellationToken);
        if (offering is null)
        {
            return SchedulingErrors.SpecialtyNotOffered;
        }

        var rules = await clinic.GetRulesAsync(cancellationToken);
        var schedule = await db.Schedules.AsNoTracking().FirstOrDefaultAsync(s => s.SpecialistId == specialistId, cancellationToken);
        if (schedule is null)
        {
            return new SlotsResponse(specialistId, specialtyId, offering.Minutes, []);
        }

        var today = rules.Today(time);
        var from = rules.ToInstant(today, TimeOnly.MinValue);
        var to = rules.ToInstant(today.AddDays(rules.BookingWindowDays + 1), TimeOnly.MinValue);
        var busy = await db.Appointments.AsNoTracking()
            .Where(a => (a.SpecialistId == specialistId || (patientId != null && a.PatientId == patientId))
                && a.StartsAt < to && a.EndsAt > from
                && (a.Status == AppointmentStatus.Pending || a.Status == AppointmentStatus.Accepted || a.Status == AppointmentStatus.Completed))
            .Select(a => new BusyRange(a.StartsAt, a.EndsAt))
            .ToListAsync(cancellationToken);

        var days = SlotCalculator.Calculate(rules, schedule, specialtyId, offering.Minutes, busy, today, rules.BookingWindowDays, time.GetUtcNow());
        return new SlotsResponse(specialistId, specialtyId, offering.Minutes, days);
    }
}
