using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Files.Contracts;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;
using Clinica.Features.Identity.Register;

namespace Clinica.Features.Identity.Access;

internal sealed class AccountCreator(
    IdentityDbContext db,
    IFilesModule files,
    ICatalogModule catalog,
    Passwords passwords,
    TimeProvider time)
{
    public async Task<ErrorOr<Account>> CreateAsync(AccountForm form, Role role, AccountStatus status, string defaultLanguage, CancellationToken cancellationToken)
    {
        var email = Account.NormalizeEmail(form.Email);
        if (await db.Accounts.AnyAsync(a => a.Email == email, cancellationToken))
        {
            return IdentityErrors.EmailTaken;
        }

        var nationalId = form.NationalId.Trim();
        if (await db.Accounts.AnyAsync(a => a.NationalId == nationalId, cancellationToken))
        {
            return IdentityErrors.NationalIdTaken;
        }

        if (role == Role.Patient && (form.InsuranceId is not { } insuranceId || !await catalog.IsInsuranceActiveAsync(insuranceId, cancellationToken)))
        {
            return IdentityErrors.InsuranceNotFound;
        }

        Guid? avatar = null;
        if (form.Avatar is not null)
        {
            var saved = await files.SaveImageAsync(form.Avatar, cancellationToken);
            if (saved.IsError)
            {
                return saved.Errors;
            }

            avatar = saved.Value;
        }

        Guid? second = null;
        if (role == Role.Patient && form.SecondImage is not null)
        {
            var saved = await files.SaveImageAsync(form.SecondImage, cancellationToken);
            if (saved.IsError)
            {
                return saved.Errors;
            }

            second = saved.Value;
        }

        var account = Account.Create(
            new NewAccount(
                role,
                email,
                form.FirstName,
                form.LastName,
                nationalId,
                form.BirthDate,
                form.Language ?? defaultLanguage,
                form.Phone,
                avatar,
                second,
                form.InsuranceId,
                form.InsuranceNumber,
                form.Bio),
            passwords.Hash(form.Password),
            status,
            time.GetUtcNow());
        db.Accounts.Add(account);
        await db.SaveChangesAsync(cancellationToken);

        if (role == Role.Specialist)
        {
            var offerings = AccountFormValidator.ParseSpecialties(form.Specialties)
                .Select(s => new OfferingInput(s.SpecialtyId, s.Name, null))
                .ToList();
            var result = await catalog.SetOfferingsAsync(account.Id, offerings, cancellationToken);
            if (result.IsError)
            {
                return result.Errors;
            }
        }

        return account;
    }
}
