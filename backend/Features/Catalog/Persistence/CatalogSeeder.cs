using Clinica.Features.Catalog.Domain;

namespace Clinica.Features.Catalog.Persistence;

internal sealed class CatalogSeeder(CatalogDbContext db, TimeProvider time) : IDatabaseSeeder
{
    private static readonly (string Name, string Icon, int Minutes, string Description)[] Specialties =
    [
        ("Clínica médica", "stethoscope", 30, "Controles generales, chequeos y derivaciones."),
        ("Cardiología", "heart", 30, "Corazón y sistema circulatorio."),
        ("Pediatría", "baby", 30, "Salud de bebés, niños y adolescentes."),
        ("Oftalmología", "eye", 30, "Visión y salud ocular."),
        ("Otorrinolaringología", "ear", 30, "Oído, nariz y garganta."),
        ("Traumatología", "bone", 30, "Huesos, articulaciones y lesiones."),
        ("Dermatología", "skin", 30, "Piel, cabello y uñas."),
        ("Neurología", "brain", 45, "Sistema nervioso."),
        ("Odontología", "tooth", 45, "Salud bucal."),
        ("Neumonología", "lungs", 30, "Pulmones y vías respiratorias."),
    ];

    private static readonly string[] Insurances =
        ["Particular", "OSDE", "Swiss Medical", "Galeno", "Medifé", "Sancor Salud", "Omint", "IOMA", "PAMI"];

    public int Order => 10;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        if (!await db.Specialties.AnyAsync(cancellationToken))
        {
            var now = time.GetUtcNow();
            db.Specialties.AddRange(Specialties.Select(s => Specialty.Create(s.Name, s.Description, s.Icon, s.Minutes, now)));
        }

        if (!await db.Insurances.AnyAsync(cancellationToken))
        {
            db.Insurances.AddRange(Insurances.Select(Insurance.Create));
        }

        await db.SaveChangesAsync(cancellationToken);
    }
}
