using Clinica.Features.Clinic.Persistence;
using Clinica.Features.Files.Contracts;

namespace Clinica.Features.Clinic.UpdateLogo;

internal sealed class UpdateLogoHandler(ClinicDbContext db, IFilesModule files, ClinicModule module, IConfiguration configuration)
{
    public async Task<ErrorOr<ClinicResponse>> HandleAsync(IFormFile? file, CancellationToken cancellationToken)
    {
        var settings = await db.Settings.SingleAsync(cancellationToken);
        var previous = settings.LogoFileId;
        if (file is null)
        {
            settings.LogoFileId = null;
        }
        else
        {
            var saved = await files.SaveImageAsync(file, cancellationToken);
            if (saved.IsError)
            {
                return saved.Errors;
            }

            settings.LogoFileId = saved.Value;
        }

        await db.SaveChangesAsync(cancellationToken);
        await files.DeleteAsync(previous, cancellationToken);
        module.Invalidate();
        return ClinicResponse.From(settings, configuration.GetValue("Demo:Enabled", false));
    }
}
