using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Clinic.GetClinic;
using Clinica.Features.Clinic.Persistence;
using Clinica.Features.Clinic.UpdateClinic;
using Clinica.Features.Clinic.UpdateLogo;

namespace Clinica.Features.Clinic;

internal sealed class ClinicFeature : IFeature
{
    public void AddServices(IServiceCollection services, IConfiguration configuration)
    {
        services.AddModuleDbContext<ClinicDbContext>(ClinicDbContext.SchemaName);
        services.AddScoped<ClinicModule>();
        services.AddScoped<IClinicModule>(sp => sp.GetRequiredService<ClinicModule>());
    }

    public void MapEndpoints(IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/clinic").WithTags("Clinic");
        GetClinicEndpoint.Map(group);
        UpdateClinicEndpoint.Map(group);
        UpdateLogoEndpoint.Map(group);
    }
}
