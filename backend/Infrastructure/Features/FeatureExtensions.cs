using System.Reflection;
using Clinica.Infrastructure.Persistence;
using Clinica.Shared;
using Clinica.Shared.Events;

namespace Clinica.Infrastructure.Features;

public static class FeatureExtensions
{
    public static IServiceCollection AddFeatures(
        this IServiceCollection services,
        IConfiguration configuration,
        Assembly assembly)
    {
        var types = assembly.GetTypes().Where(t => t is { IsAbstract: false, IsInterface: false, IsGenericTypeDefinition: false }).ToList();

        var features = types
            .Where(t => typeof(IFeature).IsAssignableFrom(t))
            .OrderBy(t => t.FullName, StringComparer.Ordinal)
            .Select(t => (IFeature)Activator.CreateInstance(t)!)
            .ToList();

        foreach (var feature in features)
        {
            feature.AddServices(services, configuration);
        }

        foreach (var type in types)
        {
            var eventHandlers = type.GetInterfaces()
                .Where(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IEventHandler<>))
                .ToList();
            foreach (var contract in eventHandlers)
            {
                services.AddScoped(contract, type);
            }

            if (typeof(IDatabaseSeeder).IsAssignableFrom(type))
            {
                services.AddScoped(typeof(IDatabaseSeeder), type);
            }
            else if (eventHandlers.Count == 0 && type.Name.EndsWith("Handler", StringComparison.Ordinal) && type.Namespace?.Contains(".Features.", StringComparison.Ordinal) == true)
            {
                services.AddScoped(type);
            }
        }

        services.AddSingleton<IReadOnlyList<IFeature>>(features);
        return services;
    }

    public static IEndpointRouteBuilder MapFeatures(this IEndpointRouteBuilder app)
    {
        foreach (var feature in app.ServiceProvider.GetRequiredService<IReadOnlyList<IFeature>>())
        {
            feature.MapEndpoints(app);
        }

        return app;
    }
}
