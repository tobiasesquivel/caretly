using Clinica.Features.Identity.Access;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Credentials;
using Clinica.Features.Identity.Demo;
using Clinica.Features.Identity.Login;
using Clinica.Features.Identity.Persistence;
using Clinica.Features.Identity.Profile;
using Clinica.Features.Identity.Register;
using Clinica.Features.Identity.Reports;
using Clinica.Features.Identity.SessionInfo;
using Clinica.Features.Identity.Users;
using Clinica.Features.Identity.Verification;
using Microsoft.AspNetCore.Authentication;

namespace Clinica.Features.Identity;

internal sealed class IdentityFeature : IFeature
{
    public void AddServices(IServiceCollection services, IConfiguration configuration)
    {
        services.AddModuleDbContext<IdentityDbContext>(IdentityDbContext.SchemaName);
        services.AddScoped<IIdentityModule, IdentityModule>();
        services.AddSingleton<Passwords>();
        services.AddScoped<SessionManager>();
        services.AddScoped<VerificationCodes>();
        services.AddScoped<AccountCreator>();
        services.AddScoped<ProfileReader>();
        services.AddAuthentication(SessionAuthenticationHandler.SchemeName)
            .AddScheme<AuthenticationSchemeOptions, SessionAuthenticationHandler>(SessionAuthenticationHandler.SchemeName, null);
    }

    public void MapEndpoints(IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api/v1");
        var auth = api.MapGroup("/auth").WithTags("Auth");
        SessionEndpoints.Map(auth);
        RegisterEndpoint.Map(auth);
        LoginEndpoint.Map(auth);
        VerificationEndpoints.Map(auth);
        PasswordsEndpoints.Map(auth);
        DemoAccountsEndpoint.Map(auth);
        ProfileEndpoints.Map(api);
        UsersEndpoints.Map(api);
        LoginsReportEndpoint.Map(api);
    }
}
