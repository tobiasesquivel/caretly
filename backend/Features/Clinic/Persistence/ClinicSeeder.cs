using Clinica.Features.Clinic.Domain;

namespace Clinica.Features.Clinic.Persistence;

internal sealed class ClinicSeeder(ClinicDbContext db, IConfiguration configuration) : IDatabaseSeeder
{
    private const string DemoName = "Clínica del Parque";
    private const string LegacyName = "Clínica Online";
    private const string LegacyTagline = "Tu salud, a un toque.";

    public int Order => 0;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        var demo = configuration.GetValue("Demo:Enabled", false);
        var existing = await db.Settings.SingleOrDefaultAsync(cancellationToken);
        if (existing is not null)
        {
            if (demo)
            {
                await RenameLegacyDemoAsync(existing, cancellationToken);
            }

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

        if (demo)
        {
            if (configuration["Clinic:Name"] is not { Length: > 0 })
            {
                settings.Name = DemoName;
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

    private async Task RenameLegacyDemoAsync(ClinicSettings settings, CancellationToken cancellationToken)
    {
        var changed = false;
        if (settings.Name == LegacyName)
        {
            settings.Name = configuration["Clinic:Name"] is { Length: > 0 } name ? name : DemoName;
            changed = true;
        }

        if (settings.Tagline == LegacyTagline)
        {
            settings.Tagline = null;
            changed = true;
        }

        if (changed)
        {
            await db.SaveChangesAsync(cancellationToken);
        }
    }
}
