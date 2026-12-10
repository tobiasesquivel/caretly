using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Appointments;

internal static class AppointmentScope
{
    public static IQueryable<Appointment> VisibleTo(this IQueryable<Appointment> source, Viewer viewer) => viewer.Role switch
    {
        Role.Patient => source.Where(a => a.PatientId == viewer.Id),
        Role.Specialist => source.Where(a => a.SpecialistId == viewer.Id),
        _ => source,
    };
}
