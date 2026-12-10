using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Identity.Access;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;
using Clinica.Features.Notifications.Contracts;

namespace Clinica.Features.Identity.Verification;

internal sealed class VerificationHandler(
    IdentityDbContext db,
    VerificationCodes codes,
    SessionManager sessions,
    IClinicModule clinic,
    INotificationsModule notifications,
    ICatalogModule catalog,
    IIdentityModule identity,
    TimeProvider time)
{
    public async Task<ErrorOr<Success>> ResendAsync(EmailOnlyRequest request, CancellationToken cancellationToken)
    {
        var email = Account.NormalizeEmail(request.Email);
        var account = await db.Accounts.FirstOrDefaultAsync(a => a.Email == email, cancellationToken);
        if (account is null || account.Status != AccountStatus.PendingVerification)
        {
            return Result.Success;
        }

        var code = await codes.IssueAsync(account.Id, CodePurpose.VerifyEmail, cancellationToken);
        if (code.IsError)
        {
            return code.Errors;
        }

        await notifications.EnqueueAsync(
            [new EmailRequest(account.Email, account.Language, EmailTemplate.VerificationCode, new Dictionary<string, string> { ["name"] = account.FirstName, ["code"] = code.Value })],
            cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return Result.Success;
    }

    public async Task<ErrorOr<RegistrationResponse>> ConfirmAsync(CodeRequest request, CancellationToken cancellationToken)
    {
        var email = Account.NormalizeEmail(request.Email);
        var account = await db.Accounts.FirstOrDefaultAsync(a => a.Email == email, cancellationToken);
        if (account is null || account.Status != AccountStatus.PendingVerification)
        {
            return IdentityErrors.InvalidCode;
        }

        if (!await codes.TryConsumeAsync(account.Id, CodePurpose.VerifyEmail, request.Code, cancellationToken))
        {
            await db.SaveChangesAsync(cancellationToken);
            return IdentityErrors.InvalidCode;
        }

        var rules = await clinic.GetRulesAsync(cancellationToken);
        account.VerifyEmail(rules.RequireSpecialistApproval, time.GetUtcNow());
        if (account.Status == AccountStatus.Active)
        {
            account.RecordLogin(time.GetUtcNow());
            sessions.Open(account);
        }
        else
        {
            await SpecialistNotices.NotifyAdminsAsync(account, catalog, identity, notifications, cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);
        return new RegistrationResponse(account.Status, account.Email, account.Status == AccountStatus.Active ? MeResponse.From(account) : null);
    }
}
