using System.Security.Claims;
using System.Text.Encodings.Web;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace Clinica.Features.Identity.Access;

internal sealed class SessionAuthenticationHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    IdentityDbContext db,
    TimeProvider time) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "session";

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (Request.Cookies[SessionCookie.Name] is not { Length: > 0 } token)
        {
            return AuthenticateResult.NoResult();
        }

        var hash = SessionTokens.Hash(token);
        var now = time.GetUtcNow();
        var session = await (
            from s in db.Sessions.AsNoTracking()
            join a in db.Accounts.AsNoTracking() on s.AccountId equals a.Id
            where s.TokenHash == hash && s.ExpiresAt > now && a.Status == AccountStatus.Active
            select new { s.Id, s.AccountId, s.LastSeenAt, a.Role })
            .FirstOrDefaultAsync(Context.RequestAborted);
        if (session is null)
        {
            SessionCookie.Delete(Context);
            return AuthenticateResult.NoResult();
        }

        if (now - session.LastSeenAt > Domain.Session.RefreshAfter)
        {
            var expires = now.Add(Domain.Session.Lifetime);
            await db.Sessions
                .Where(s => s.Id == session.Id)
                .ExecuteUpdateAsync(u => u.SetProperty(s => s.LastSeenAt, now).SetProperty(s => s.ExpiresAt, expires), Context.RequestAborted);
            SessionCookie.Write(Context, token, expires);
        }

        var identity = new ClaimsIdentity(
            [
                new Claim(ClaimTypes.NameIdentifier, session.AccountId.ToString()),
                new Claim(ClaimTypes.Role, session.Role.ToString()),
                new Claim(SessionManager.SessionIdClaim, session.Id.ToString()),
            ],
            SchemeName);
        return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName));
    }

    protected override Task HandleChallengeAsync(AuthenticationProperties properties) =>
        WriteProblemAsync(StatusCodes.Status401Unauthorized, "Auth.Required", "Sign in to continue.");

    protected override Task HandleForbiddenAsync(AuthenticationProperties properties) =>
        WriteProblemAsync(StatusCodes.Status403Forbidden, "Auth.Forbidden", "You do not have permission to do this.");

    private Task WriteProblemAsync(int status, string code, string title)
    {
        Response.StatusCode = status;
        return Response.WriteAsJsonAsync(
            new { status, title, code },
            options: null,
            contentType: "application/problem+json",
            cancellationToken: Context.RequestAborted);
    }
}
