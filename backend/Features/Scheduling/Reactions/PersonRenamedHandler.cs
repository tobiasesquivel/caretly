using Clinica.Features.Identity.Contracts;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.Reactions;

internal sealed class PersonRenamedHandler(SchedulingDbContext db) : IEventHandler<PersonRenamed>
{
    private const int Batch = 500;

    public async Task HandleAsync(PersonRenamed @event, CancellationToken cancellationToken)
    {
        var ids = await db.Appointments
            .Where(a => a.PatientId == @event.PersonId || a.SpecialistId == @event.PersonId)
            .Select(a => a.Id)
            .ToListAsync(cancellationToken);

        foreach (var chunk in ids.Chunk(Batch))
        {
            var page = await db.Appointments.Where(a => chunk.Contains(a.Id)).ToListAsync(cancellationToken);
            foreach (var appointment in page)
            {
                appointment.RenamePerson(@event.PersonId, @event.FullName);
            }

            await db.SaveChangesAsync(cancellationToken);
            db.ChangeTracker.Clear();
        }
    }
}
