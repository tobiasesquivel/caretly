using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Identity.Access;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;
using Clinica.Features.Notifications.Contracts;

namespace Clinica.Features.Identity.Register;

internal sealed class RegisterHandler(
    AccountCreator creator,
    IClinicModule clinic,
    ICaptcha captcha,
    VerificationCodes codes,
    SessionManager sessions,
    INotificationsModule notifications,
    ICatalogModule catalog,
    IIdentityModule identity,
    IdentityDbContext db)
{
    public async Task<ErrorOr<RegistrationResponse>> HandleAsync(AccountForm form, CancellationToken cancellationToken)
    {
        var rules = await clinic.GetRulesAsync(cancellationToken);
        var role = form.Role == "specialist" ? Role.Specialist : form.Role == "patient" ? Role.Patient : (Role?)null;
        if (role is null
            || (role == Role.Patient && !rules.AllowPatientRegistration)
            || (role == Role.Specialist && !rules.AllowSpecialistRegistration))
        {
            return IdentityErrors.RegistrationClosed;
        }

        if (rules.CaptchaEnabled && !captcha.Verify(form.CaptchaToken, form.CaptchaAnswer))
        {
            return IdentityErrors.CaptchaFailed;
        }

        var status = rules.RequireEmailVerification
            ? AccountStatus.PendingVerification
            : role == Role.Specialist && rules.RequireSpecialistApproval ? AccountStatus.PendingApproval : AccountStatus.Active;

        var created = await creator.CreateAsync(form, role.Value, status, rules.DefaultLanguage, cancellationToken);
        if (created.IsError)
        {
            return created.Errors;
        }

        var account = created.Value;
        if (status == AccountStatus.PendingVerification)
        {
            var code = await codes.IssueAsync(account.Id, CodePurpose.VerifyEmail, cancellationToken);
            await notifications.EnqueueAsync(
                [new EmailRequest(account.Email, account.Language, EmailTemplate.VerificationCode, new Dictionary<string, string> { ["name"] = account.FirstName, ["code"] = code.Value })],
                cancellationToken);
        }
        else if (status == AccountStatus.PendingApproval)
        {
            await SpecialistNotices.NotifyAdminsAsync(account, catalog, identity, notifications, cancellationToken);
        }
        else
        {
            sessions.Open(account);
        }

        await db.SaveChangesAsync(cancellationToken);
        return new RegistrationResponse(status, account.Email, status == AccountStatus.Active ? MeResponse.From(account) : null);
    }
}
