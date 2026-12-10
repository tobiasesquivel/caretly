using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Catalog.Insurances;
using Clinica.Features.Catalog.Persistence;
using Clinica.Features.Catalog.Reports;
using Clinica.Features.Catalog.Specialists;
using Clinica.Features.Catalog.Specialties;

namespace Clinica.Features.Catalog;

internal sealed class CatalogFeature : IFeature
{
    public void AddServices(IServiceCollection services, IConfiguration configuration)
    {
        services.AddModuleDbContext<CatalogDbContext>(CatalogDbContext.SchemaName);
        services.AddScoped<ICatalogModule, CatalogModule>();
    }

    public void MapEndpoints(IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api/v1");
        SpecialtiesEndpoints.Map(api);
        InsurancesEndpoints.Map(api);
        SpecialistsEndpoints.Map(api);
        SpecialistsBySpecialtyEndpoint.Map(api);
    }
}
