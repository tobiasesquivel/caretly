using Clinica.Features.Catalog.Domain;
using Clinica.Features.Catalog.Persistence;

namespace Clinica.Features.Catalog.Insurances;

internal sealed class InsurancesHandler(CatalogDbContext db)
{
    public async Task<IReadOnlyList<InsuranceResponse>> ListAsync(bool includeInactive, CancellationToken cancellationToken) =>
        await db.Insurances.AsNoTracking()
            .Where(i => includeInactive || i.IsActive)
            .OrderBy(i => i.Name == "Particular" ? 0 : 1)
            .ThenBy(i => i.Name)
            .Select(i => new InsuranceResponse(i.Id, i.Name, i.IsActive, i.Version))
            .ToListAsync(cancellationToken);

    public async Task<ErrorOr<InsuranceResponse>> CreateAsync(InsuranceRequest request, CancellationToken cancellationToken)
    {
        var normalized = SearchText.Normalize(request.Name.Trim());
        if (await db.Insurances.AnyAsync(i => i.NormalizedName == normalized, cancellationToken))
        {
            return CatalogErrors.InsuranceDuplicate;
        }

        var insurance = Insurance.Create(request.Name);
        db.Insurances.Add(insurance);
        await db.SaveChangesAsync(cancellationToken);
        return new InsuranceResponse(insurance.Id, insurance.Name, insurance.IsActive, insurance.Version);
    }

    public async Task<ErrorOr<InsuranceResponse>> UpdateAsync(Guid id, InsuranceRequest request, CancellationToken cancellationToken)
    {
        var insurance = await db.Insurances.FirstOrDefaultAsync(i => i.Id == id, cancellationToken);
        if (insurance is null)
        {
            return CatalogErrors.InsuranceNotFound;
        }

        if (insurance.Version != request.Version)
        {
            return CatalogErrors.InsuranceConflict;
        }

        var normalized = SearchText.Normalize(request.Name.Trim());
        if (await db.Insurances.AnyAsync(i => i.Id != id && i.NormalizedName == normalized, cancellationToken))
        {
            return CatalogErrors.InsuranceDuplicate;
        }

        insurance.Update(request.Name, request.IsActive);
        await db.SaveChangesAsync(cancellationToken);
        return new InsuranceResponse(insurance.Id, insurance.Name, insurance.IsActive, insurance.Version);
    }
}
