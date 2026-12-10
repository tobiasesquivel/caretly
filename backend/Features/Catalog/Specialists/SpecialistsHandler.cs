using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Catalog.Persistence;
using Clinica.Features.Identity.Contracts;

namespace Clinica.Features.Catalog.Specialists;

internal sealed class SpecialistsHandler(CatalogDbContext db, ICatalogModule catalog, IIdentityModule identity, ICurrentUser user)
{
    public async Task<IReadOnlyList<SpecialistCardResponse>> ListAsync(Guid? specialtyId, CancellationToken cancellationToken)
    {
        var ids = await db.Offerings.AsNoTracking()
            .Where(o => specialtyId == null || o.SpecialtyId == specialtyId)
            .Select(o => o.SpecialistId)
            .Distinct()
            .ToListAsync(cancellationToken);
        var people = await identity.GetPeopleAsync(ids, cancellationToken);
        var active = people.Values.Where(p => p.Status == AccountStatus.Active).ToList();
        var offerings = await catalog.GetOfferingsAsync([.. active.Select(p => p.Id)], cancellationToken);
        return
        [
            .. active
                .OrderBy(p => p.LastName, StringComparer.CurrentCulture)
                .ThenBy(p => p.FirstName, StringComparer.CurrentCulture)
                .Select(p => new SpecialistCardResponse(p.Id, p.FullName, p.AvatarUrl, p.Bio, offerings.GetValueOrDefault(p.Id) ?? [])),
        ];
    }

    public async Task<ErrorOr<IReadOnlyList<OfferingInfo>>> UpdateMineAsync(UpdateMyOfferingsRequest request, CancellationToken cancellationToken)
    {
        var result = await catalog.SetOfferingsAsync(
            user.Id,
            [.. request.Items.Select(i => new OfferingInput(i.SpecialtyId, i.Name, i.Minutes))],
            cancellationToken);
        if (result.IsError)
        {
            return result.Errors;
        }

        var offerings = await catalog.GetOfferingsAsync([user.Id], cancellationToken);
        return ErrorOrFactory.From(offerings.GetValueOrDefault(user.Id) ?? []);
    }
}
