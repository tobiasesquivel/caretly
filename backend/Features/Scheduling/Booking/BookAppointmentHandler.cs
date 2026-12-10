using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Notifications.Contracts;
using Clinica.Features.Scheduling.Appointments;
using Clinica.Features.Scheduling.Domain;
using Clinica.Features.Scheduling.Persistence;
using Clinica.Features.Scheduling.Slots;

namespace Clinica.Features.Scheduling.Booking;

internal sealed class BookAppointmentHandler(
    SchedulingDbContext db,
    SlotFinder slots,
    ICatalogModule catalog,
    IIdentityModule identity,
    IClinicModule clinic,
    ICaptcha captcha,
    AppointmentReader reader,
    AppointmentNotices notices,
    ICurrentUser user,
    TimeProvider time)
{
    public async Task<ErrorOr<AppointmentResponse>> HandleAsync(BookAppointmentRequest request, CancellationToken cancellationToken)
    {
        var patientId = user.Role == Role.Patient ? user.Id : request.PatientId;
        if (patientId is null)
        {
            return SchedulingErrors.PatientRequired;
        }

        var rules = await clinic.GetRulesAsync(cancellationToken);
        if (user.Role == Role.Patient && rules.CaptchaEnabled && !captcha.Verify(request.Captcha?.Token, request.Captcha?.Answer))
        {
            return SchedulingErrors.CaptchaFailed;
        }

        var people = await identity.GetPeopleAsync([patientId.Value, request.SpecialistId], cancellationToken);
        if (!people.TryGetValue(patientId.Value, out var patient) || patient.Role != Role.Patient || patient.Status != AccountStatus.Active
            || !people.TryGetValue(request.SpecialistId, out var specialist) || specialist.Role != Role.Specialist || specialist.Status != AccountStatus.Active)
        {
            return SchedulingErrors.PersonUnavailable;
        }

        var offering = await catalog.GetOfferingAsync(request.SpecialistId, request.SpecialtyId, cancellationToken);
        if (offering is null)
        {
            return SchedulingErrors.SpecialtyNotOffered;
        }

        var available = await slots.FindAsync(request.SpecialistId, request.SpecialtyId, patientId, cancellationToken);
        if (available.IsError)
        {
            return available.Errors;
        }

        var slot = available.Value.Days.SelectMany(d => d.Slots).FirstOrDefault(s => s.StartsAt == request.StartsAt);
        if (slot is null)
        {
            return SchedulingErrors.SlotUnavailable;
        }

        if (!slot.Available)
        {
            return SchedulingErrors.SlotTaken;
        }

        var appointment = Appointment.Book(
            patient.Id,
            patient.FullName,
            specialist.Id,
            specialist.FullName,
            offering.SpecialtyId,
            offering.Name,
            offering.Icon,
            request.StartsAt,
            offering.Minutes,
            user.Id,
            time.GetUtcNow());
        db.Appointments.Add(appointment);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation(AppointmentConfiguration.SpecialistSlotIndex))
        {
            return SchedulingErrors.SlotTaken;
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation(AppointmentConfiguration.PatientSlotIndex))
        {
            return SchedulingErrors.PatientBusy;
        }

        await notices.SendAsync([(appointment, appointment.SpecialistId, EmailTemplate.AppointmentRequested, null)], cancellationToken);
        return await reader.ReadAsync(appointment, cancellationToken);
    }
}
