using Clinica.Features.Identity.Access;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;
using Clinica.Features.Identity.Verification;
using Clinica.Features.Notifications.Contracts;

namespace Clinica.Features.Identity.Credentials;

internal sealed class PasswordsHandler(
    IdentityDbContext db,
    VerificationCodes codes,
    Passwords passwords,
    SessionManager sessions,
    ICurrentUser user,
    INotificationsModule notifications)
{
    public async Task<ErrorOr<Success>> ForgotAsync(EmailOnlyRequest request, CancellationToken cancellationToken)
    {
        var email = Account.NormalizeEmail(request.Email);
        var account = await db.Accounts.FirstOrDefaultAsync(a => a.Email == email && a.Status != AccountStatus.Disabled, cancellationToken);
        if (account is null)
        {
            return Result.Success;
        }

        var code = await codes.IssueAsync(account.Id, CodePurpose.ResetPassword, cancellationToken);
        if (code.IsError)
        {
            return Result.Success;
        }

        await notifications.EnqueueAsync(
            [new EmailRequest(account.Email, account.Language, EmailTemplate.PasswordReset, new Dictionary<string, string> { ["name"] = account.FirstName, ["code"] = code.Value })],
            cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return Result.Success;
    }

    public async Task<ErrorOr<Success>> ResetAsync(ResetPasswordRequest request, CancellationToken cancellationToken)
    {
        var email = Account.NormalizeEmail(request.Email);
        var account = await db.Accounts.FirstOrDefaultAsync(a => a.Email == email && a.Status != AccountStatus.Disabled, cancellationToken);
        if (account is null)
        {
            return IdentityErrors.InvalidCode;
        }

        if (!await codes.TryConsumeAsync(account.Id, CodePurpose.ResetPassword, request.Code, cancellationToken))
        {
            await db.SaveChangesAsync(cancellationToken);
            return IdentityErrors.InvalidCode;
        }

        account.ChangePassword(passwords.Hash(request.NewPassword));
        await db.SaveChangesAsync(cancellationToken);
        await sessions.CloseAllAsync(account.Id, keepCurrent: false, cancellationToken);
        return Result.Success;
    }

    public async Task<ErrorOr<Success>> ChangeAsync(ChangePasswordRequest request, CancellationToken cancellationToken)
    {
        var account = await db.Accounts.FirstAsync(a => a.Id == user.Id, cancellationToken);
        if (!passwords.Verify(account, request.CurrentPassword).Valid)
        {
            return IdentityErrors.WrongPassword;
        }

        account.ChangePassword(passwords.Hash(request.NewPassword));
        await db.SaveChangesAsync(cancellationToken);
        await sessions.CloseAllAsync(account.Id, keepCurrent: true, cancellationToken);
        return Result.Success;
    }
}
