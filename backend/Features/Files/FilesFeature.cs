using Clinica.Features.Files.Contracts;
using Clinica.Features.Files.GetFile;
using Clinica.Features.Files.Persistence;

namespace Clinica.Features.Files;

internal sealed class FilesFeature : IFeature
{
    public void AddServices(IServiceCollection services, IConfiguration configuration)
    {
        services.AddModuleDbContext<FilesDbContext>(FilesDbContext.SchemaName);
        services.AddScoped<IFilesModule, FilesModule>();
    }

    public void MapEndpoints(IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/files").WithTags("Files");
        GetFileEndpoint.Map(group);
    }
}
