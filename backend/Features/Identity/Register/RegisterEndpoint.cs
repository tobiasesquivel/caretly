using Clinica.Infrastructure;

namespace Clinica.Features.Identity.Register;

internal static class RegisterEndpoint
{
    public static void Map(RouteGroupBuilder auth) =>
        auth.MapPost("/register", async ([FromForm] AccountForm form, RegisterHandler handler, CancellationToken cancellationToken) =>
            (await handler.HandleAsync(form, cancellationToken)).ToResult(r => TypedResults.Created("/api/v1/auth/me", r)))
            .AllowAnonymous()
            .DisableAntiforgery()
            .RequireRateLimiting(PlatformExtensions.AuthRateLimit)
            .Validate<AccountForm>()
            .WithTransaction();
}
