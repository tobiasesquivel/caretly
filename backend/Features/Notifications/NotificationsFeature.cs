using Clinica.Features.Notifications.Contracts;
using Clinica.Features.Notifications.Dispatch;
using Clinica.Features.Notifications.Persistence;

namespace Clinica.Features.Notifications;

internal sealed class NotificationsFeature : IFeature
{
    public void AddServices(IServiceCollection services, IConfiguration configuration)
    {
        services.AddModuleDbContext<NotificationsDbContext>(NotificationsDbContext.SchemaName);
        services.AddScoped<INotificationsModule, NotificationsModule>();
        services.Configure<SmtpOptions>(configuration.GetSection("Smtp"));
        if (configuration.GetValue("Notifications:DispatcherEnabled", true))
        {
            services.AddHostedService<EmailDispatcher>();
        }
    }

    public void MapEndpoints(IEndpointRouteBuilder app)
    {
    }
}
