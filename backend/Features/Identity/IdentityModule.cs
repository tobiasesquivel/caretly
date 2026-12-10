using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;

namespace Clinica.Features.Identity;

internal sealed class IdentityModule(IdentityDbContext db) : IIdentityModule
{
    public async Task<IReadOnlyDictionary<Guid, PersonSummary>> GetPeopleAsync(IReadOnlyCollection<Guid> ids, CancellationToken cancellationToken)
    {
        if (ids.Count == 0)
        {
            return new Dictionary<Guid, PersonSummary>();
        }

        var accounts = await db.Accounts.AsNoTracking().Where(a => ids.Contains(a.Id)).ToListAsync(cancellationToken);
        return accounts.ToDictionary(a => a.Id, ToSummary);
    }

    public async Task<IReadOnlyList<PersonSummary>> ListActiveAsync(Role role, CancellationToken cancellationToken)
    {
        var accounts = await db.Accounts.AsNoTracking()
            .Where(a => a.Role == role && a.Status == AccountStatus.Active)
            .OrderBy(a => a.LastName)
            .ToListAsync(cancellationToken);
        return [.. accounts.Select(ToSummary)];
    }

    private static PersonSummary ToSummary(Account a) => new(
        a.Id, a.Role, a.Status, a.Email, a.Language, a.FirstName, a.LastName, a.FullName,
        FileUrl.For(a.AvatarFileId), a.NationalId, a.BirthDate, a.InsuranceId, a.InsuranceNumber, a.Bio);
}
