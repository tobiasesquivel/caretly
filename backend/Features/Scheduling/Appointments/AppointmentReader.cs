using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Appointments;

internal sealed class AppointmentReader(IIdentityModule identity, IClinicModule clinic, ICurrentUser user, TimeProvider time)
{
    public Viewer Viewer => new(user.Id, user.Role);

    public async Task<IReadOnlyList<AppointmentResponse>> ReadAsync(IReadOnlyList<Appointment> appointments, CancellationToken cancellationToken)
    {
        if (appointments.Count == 0)
        {
            return [];
        }

        var ids = appointments.SelectMany(a => new[] { a.PatientId, a.SpecialistId }).Distinct().ToList();
        var people = await identity.GetPeopleAsync(ids, cancellationToken);
        var rules = await clinic.GetRulesAsync(cancellationToken);
        var now = time.GetUtcNow();
        var viewer = Viewer;
        return [.. appointments.Select(a => Map(a, people, viewer, now, rules.CancellationNoticeHours))];
    }

    public async Task<AppointmentResponse> ReadAsync(Appointment appointment, CancellationToken cancellationToken) =>
        (await ReadAsync([appointment], cancellationToken))[0];

    private static AppointmentResponse Map(Appointment a, IReadOnlyDictionary<Guid, PersonSummary> people, Viewer viewer, DateTimeOffset now, int noticeHours) => new(
        a.Id,
        a.Status,
        a.StartsAt,
        a.EndsAt,
        new SpecialtyRef(a.SpecialtyId, a.SpecialtyName, a.SpecialtyIcon),
        new PersonRef(a.SpecialistId, a.SpecialistName, people.GetValueOrDefault(a.SpecialistId)?.AvatarUrl),
        new PersonRef(a.PatientId, a.PatientName, people.GetValueOrDefault(a.PatientId)?.AvatarUrl),
        a.Cancellation,
        a.Rejection,
        a.Review,
        RecordResponse.From(a.Record),
        a.Rating,
        a.Survey,
        a.ConfirmedAt,
        a.ArrivedAt,
        a.CreatedAt,
        a.Version,
        AppointmentRules.Allowed(a, viewer, now, noticeHours));
}
