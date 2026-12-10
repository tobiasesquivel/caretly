using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Persistence;

internal sealed class RecordFieldSeeder(SchedulingDbContext db) : IDatabaseSeeder
{
    public int Order => 40;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        if (await db.RecordFields.AnyAsync(cancellationToken))
        {
            return;
        }

        db.RecordFields.AddRange(
            RecordField.Create("Nivel de dolor", RecordFieldKind.Range, 0, 100, null, 1),
            RecordField.Create("Frecuencia cardíaca", RecordFieldKind.Number, 30, 220, "lpm", 2),
            RecordField.Create("Fumador", RecordFieldKind.Boolean, null, null, null, 3));
        await db.SaveChangesAsync(cancellationToken);
    }
}
