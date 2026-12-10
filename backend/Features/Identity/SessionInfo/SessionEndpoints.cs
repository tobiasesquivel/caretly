using Clinica.Features.Identity.Access;
using Clinica.Features.Identity.Persistence;

namespace Clinica.Features.Identity.SessionInfo;

internal static class SessionEndpoints
{
    public static void Map(RouteGroupBuilder auth)
    {
        auth.MapGet("/csrf", () => TypedResults.NoContent()).AllowAnonymous();

        auth.MapGet("/captcha", (ICaptcha captcha) => TypedResults.Ok(captcha.Create())).AllowAnonymous();

        auth.MapPost("/logout", async (SessionManager sessions, CancellationToken cancellationToken) =>
        {
            await sessions.CloseCurrentAsync(cancellationToken);
            return TypedResults.NoContent();
        })
        .AllowAnonymous();

        auth.MapGet("/me", async Task<IResult> (ICurrentUser user, IdentityDbContext db, CancellationToken cancellationToken) =>
        {
            var account = await db.Accounts.AsNoTracking().FirstOrDefaultAsync(a => a.Id == user.Id, cancellationToken);
            return account is null ? TypedResults.Unauthorized() : TypedResults.Ok(MeResponse.From(account));
        })
        .RequireAuthorization();

        auth.MapGet("/session", async (ICurrentUser user, IdentityDbContext db, CancellationToken cancellationToken) =>
        {
            if (!user.IsAuthenticated)
            {
                return TypedResults.Ok(new SessionResponse(null));
            }

            var account = await db.Accounts.AsNoTracking().FirstOrDefaultAsync(a => a.Id == user.Id, cancellationToken);
            return TypedResults.Ok(new SessionResponse(account is null ? null : MeResponse.From(account)));
        })
        .AllowAnonymous();

        auth.MapPut("/me/language", async (LanguageRequest request, ICurrentUser user, IdentityDbContext db, CancellationToken cancellationToken) =>
        {
            await db.Accounts.Where(a => a.Id == user.Id)
                .ExecuteUpdateAsync(u => u.SetProperty(a => a.Language, request.Language), cancellationToken);
            return TypedResults.NoContent();
        })
        .RequireAuthorization()
        .Validate<LanguageRequest>();
    }
}
