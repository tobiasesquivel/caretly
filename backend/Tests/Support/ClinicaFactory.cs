using Clinica.Features.Catalog.Persistence;
using Clinica.Features.Clinic.Persistence;
using Clinica.Features.Files.Persistence;
using Clinica.Features.Identity.Persistence;
using Clinica.Features.Notifications.Persistence;
using Clinica.Features.Scheduling.Persistence;
using Clinica.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Clinica.Tests.Support;

public sealed class ClinicaFactory : WebApplicationFactory<Program>
{
    public ClinicaFactory()
    {
    }

    public TestClock Clock { get; } = new();

    public QueryCounter Queries { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Demo:Enabled"] = "false",
            ["Bootstrap:AdminEmail"] = ClinicHarness.AdminEmail,
            ["Bootstrap:AdminPassword"] = ClinicHarness.AdminPassword,
            ["Notifications:DispatcherEnabled"] = "false",
            ["Scheduling:RemindersEnabled"] = "false",
            ["RateLimiting:AuthPerMinute"] = "100000",
        }));

        builder.ConfigureTestServices(services =>
        {
            services.AddSingleton<TimeProvider>(Clock);
            services.AddSingleton(Queries);
            services.ConfigureDbContext<PlatformDbContext>(options => options.AddInterceptors(Queries));
            services.ConfigureDbContext<IdentityDbContext>(options => options.AddInterceptors(Queries));
            services.ConfigureDbContext<ClinicDbContext>(options => options.AddInterceptors(Queries));
            services.ConfigureDbContext<CatalogDbContext>(options => options.AddInterceptors(Queries));
            services.ConfigureDbContext<SchedulingDbContext>(options => options.AddInterceptors(Queries));
            services.ConfigureDbContext<NotificationsDbContext>(options => options.AddInterceptors(Queries));
            services.ConfigureDbContext<FilesDbContext>(options => options.AddInterceptors(Queries));
        });
    }
}
