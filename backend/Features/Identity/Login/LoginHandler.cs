using Clinica.Features.Identity.Access;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;

namespace Clinica.Features.Identity.Login;

internal sealed class LoginHandler(
    IdentityDbContext db,
    Passwords passwords,
    SessionManager sessions,
    ICurrentUser currentUser,
    TimeProvider time)
{
    public async Task<ErrorOr<MeResponse>> HandleAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var now = time.GetUtcNow();
        var email = Account.NormalizeEmail(request.Email);
        var account = await db.Accounts.FirstOrDefaultAsync(a => a.Email == email, cancellationToken);
        var result = Evaluate(account, request.Password, now);

        if (account is not null)
        {
            if (result.IsError && result.FirstError == IdentityErrors.InvalidCredentials)
            {
                account.RecordFailedLogin(now);
            }
            else if (!result.IsError)
            {
                account.RecordLogin(now);
                sessions.Open(account);
            }
        }

        db.LoginEvents.Add(LoginEvent.Record(email, account, !result.IsError, result.IsError ? result.FirstError.Code : null, currentUser.IpAddress, currentUser.UserAgent, now));
        await db.SaveChangesAsync(cancellationToken);
        return result.IsError ? result.Errors : MeResponse.From(account!);
    }

    private ErrorOr<Success> Evaluate(Account? account, string password, DateTimeOffset now)
    {
        if (account is null)
        {
            passwords.Hash(password);
            return IdentityErrors.InvalidCredentials;
        }

        if (account.IsLocked(now))
        {
            return IdentityErrors.Locked;
        }

        var (valid, needsRehash) = passwords.Verify(account, password);
        if (!valid)
        {
            return IdentityErrors.InvalidCredentials;
        }

        if (needsRehash)
        {
            account.ChangePassword(passwords.Hash(password));
        }

        return account.Status switch
        {
            AccountStatus.PendingVerification => IdentityErrors.EmailNotVerified,
            AccountStatus.PendingApproval => IdentityErrors.PendingApproval,
            AccountStatus.Disabled => IdentityErrors.Disabled,
            _ => Result.Success,
        };
    }
}
