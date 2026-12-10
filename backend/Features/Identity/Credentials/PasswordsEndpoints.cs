using Clinica.Features.Identity.Verification;
using Clinica.Infrastructure;

namespace Clinica.Features.Identity.Credentials;

internal static class PasswordsEndpoints
{
    public static void Map(RouteGroupBuilder auth)
    {
        auth.MapPost("/password/forgot", async (EmailOnlyRequest request, PasswordsHandler handler, CancellationToken cancellationToken) =>
            (await handler.ForgotAsync(request, cancellationToken)).ToResult(_ => TypedResults.Accepted((string?)null)))
            .AllowAnonymous()
            .RequireRateLimiting(PlatformExtensions.AuthRateLimit)
            .Validate<EmailOnlyRequest>()
            .WithTransaction();

        auth.MapPost("/password/reset", async (ResetPasswordRequest request, PasswordsHandler handler, CancellationToken cancellationToken) =>
            (await handler.ResetAsync(request, cancellationToken)).ToNoContent())
            .AllowAnonymous()
            .RequireRateLimiting(PlatformExtensions.AuthRateLimit)
            .Validate<ResetPasswordRequest>();

        auth.MapPut("/me/password", async (ChangePasswordRequest request, PasswordsHandler handler, CancellationToken cancellationToken) =>
            (await handler.ChangeAsync(request, cancellationToken)).ToNoContent())
            .RequireAuthorization()
            .RequireRateLimiting(PlatformExtensions.AuthRateLimit)
            .Validate<ChangePasswordRequest>();
    }
}
