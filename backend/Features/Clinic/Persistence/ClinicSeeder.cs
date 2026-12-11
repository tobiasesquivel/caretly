using Clinica.Features.Clinic.Domain;

namespace Clinica.Features.Clinic.Persistence;

internal sealed class ClinicSeeder(ClinicDbContext db, IConfiguration configuration) : IDatabaseSeeder
{
    public int Order => 0;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        if (await db.Settings.AnyAsync(cancellationToken))
        {
            return;
        }

        var settings = new ClinicSettings();
        if (configuration["Clinic:Name"] is { Length: > 0 } name)
        {
            settings.Name = name;
        }

        if (configuration["Clinic:TimeZone"] is { Length: > 0 } zone)
        {
            settings.TimeZone = zone;
        }

        if (configuration.GetValue("Demo:Enabled", false))
        {
            if (configuration["Clinic:Name"] is not { Length: > 0 })
            {
                settings.Name = "Clínica del Parque";
            }

            settings.Address = "Av. Corrientes 1234, CABA";
            settings.Phone = "+54 11 4000-1234";
            settings.Email = "turnos@clinica.local";
            settings.Website = "https://clinica.local";
            settings.CaptchaEnabled = false;
        }

        db.Settings.Add(settings);
        await db.SaveChangesAsync(cancellationToken);
    }
}
