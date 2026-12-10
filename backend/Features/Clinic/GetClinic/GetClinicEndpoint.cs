using Clinica.Features.Clinic.Persistence;

namespace Clinica.Features.Clinic.GetClinic;

internal static class GetClinicEndpoint
{
    public static void Map(RouteGroupBuilder group) =>
        group.MapGet("/", async (ClinicDbContext db, IConfiguration configuration, CancellationToken cancellationToken) =>
        {
            var settings = await db.Settings.AsNoTracking().SingleAsync(cancellationToken);
            return TypedResults.Ok(ClinicResponse.From(settings, configuration.GetValue("Demo:Enabled", false)));
        })
        .AllowAnonymous();
}
