using Clinica.Infrastructure;

namespace Clinica.Features.Identity.Login;

internal static class LoginEndpoint
{
    public static void Map(RouteGroupBuilder auth) =>
        auth.MapPost("/login", async (LoginRequest request, LoginHandler handler, CancellationToken cancellationToken) =>
            (await handler.HandleAsync(request, cancellationToken)).ToOk())
            .AllowAnonymous()
            .RequireRateLimiting(PlatformExtensions.AuthRateLimit)
            .Validate<LoginRequest>();
}
