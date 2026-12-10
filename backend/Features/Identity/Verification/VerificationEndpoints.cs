using Clinica.Infrastructure;

namespace Clinica.Features.Identity.Verification;

internal static class VerificationEndpoints
{
    public static void Map(RouteGroupBuilder auth)
    {
        auth.MapPost("/verification/resend", async (EmailOnlyRequest request, VerificationHandler handler, CancellationToken cancellationToken) =>
            (await handler.ResendAsync(request, cancellationToken)).ToResult(_ => TypedResults.Accepted((string?)null)))
            .AllowAnonymous()
            .RequireRateLimiting(PlatformExtensions.AuthRateLimit)
            .Validate<EmailOnlyRequest>()
            .WithTransaction();

        auth.MapPost("/verification/confirm", async (CodeRequest request, VerificationHandler handler, CancellationToken cancellationToken) =>
            (await handler.ConfirmAsync(request, cancellationToken)).ToOk())
            .AllowAnonymous()
            .RequireRateLimiting(PlatformExtensions.AuthRateLimit)
            .Validate<CodeRequest>();
    }
}
