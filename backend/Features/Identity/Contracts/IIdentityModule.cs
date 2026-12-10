namespace Clinica.Features.Identity.Contracts;

public interface IIdentityModule
{
    Task<IReadOnlyDictionary<Guid, PersonSummary>> GetPeopleAsync(IReadOnlyCollection<Guid> ids, CancellationToken cancellationToken);

    Task<IReadOnlyList<PersonSummary>> ListActiveAsync(Role role, CancellationToken cancellationToken);
}
