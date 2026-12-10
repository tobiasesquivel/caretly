using System.Security.Claims;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;

namespace Clinica.Features.Identity.Access;

internal sealed class SessionManager(IdentityDbContext db, IHttpContextAccessor accessor, ICurrentUser currentUser, TimeProvider time)
{
    public const string SessionIdClaim = "sid";

    private HttpContext Http => accessor.HttpContext ?? throw new InvalidOperationException("No HTTP context.");

    public void Open(Account account)
    {
        var (token, hash) = SessionTokens.Generate();
        var session = Session.Open(account.Id, hash, currentUser.IpAddress, currentUser.UserAgent, time.GetUtcNow());
        db.Sessions.Add(session);
        SessionCookie.Write(Http, token, session.ExpiresAt);
    }

    public async Task CloseCurrentAsync(CancellationToken cancellationToken)
    {
        if (Http.Request.Cookies[SessionCookie.Name] is { Length: > 0 } token)
        {
            var hash = SessionTokens.Hash(token);
            await db.Sessions.Where(s => s.TokenHash == hash).ExecuteDeleteAsync(cancellationToken);
        }

        SessionCookie.Delete(Http);
    }

    public Task CloseAllAsync(Guid accountId, bool keepCurrent, CancellationToken cancellationToken)
    {
        var current = keepCurrent && Guid.TryParse(Http.User.FindFirstValue(SessionIdClaim), out var sid) ? sid : Guid.Empty;
        return db.Sessions.Where(s => s.AccountId == accountId && s.Id != current).ExecuteDeleteAsync(cancellationToken);
    }
}
