using Clinica.Features.Catalog.Domain;
using Clinica.Features.Catalog.Persistence;
using Clinica.Features.Identity.Contracts;

namespace Clinica.Features.Catalog.Specialties;

internal sealed class SpecialtiesHandler(CatalogDbContext db, IIdentityModule identity, TimeProvider time)
{
    public async Task<IReadOnlyList<SpecialtyResponse>> ListAsync(bool includeInactive, CancellationToken cancellationToken)
    {
        var specialties = await db.Specialties.AsNoTracking()
            .Where(s => includeInactive || s.IsActive)
            .OrderBy(s => s.Name)
            .ToListAsync(cancellationToken);
        var offerings = await db.Offerings.AsNoTracking()
            .Select(o => new { o.SpecialistId, o.SpecialtyId })
            .ToListAsync(cancellationToken);
        var people = await identity.GetPeopleAsync([.. offerings.Select(o => o.SpecialistId).Distinct()], cancellationToken);
        var counts = offerings
            .Where(o => people.TryGetValue(o.SpecialistId, out var p) && p.Status == AccountStatus.Active)
            .GroupBy(o => o.SpecialtyId)
            .ToDictionary(g => g.Key, g => g.Count());
        return [.. specialties.Select(s => ToResponse(s, counts.GetValueOrDefault(s.Id)))];
    }

    public async Task<ErrorOr<SpecialtyResponse>> CreateAsync(SpecialtyRequest request, CancellationToken cancellationToken)
    {
        var normalized = SearchText.Normalize(request.Name.Trim());
        if (await db.Specialties.AnyAsync(s => s.NormalizedName == normalized, cancellationToken))
        {
            return CatalogErrors.SpecialtyDuplicate;
        }

        var specialty = Specialty.Create(request.Name, request.Description, request.Icon, request.DefaultMinutes, time.GetUtcNow());
        db.Specialties.Add(specialty);
        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(specialty, 0);
    }

    public async Task<ErrorOr<SpecialtyResponse>> UpdateAsync(Guid id, SpecialtyRequest request, CancellationToken cancellationToken)
    {
        var specialty = await db.Specialties.FirstOrDefaultAsync(s => s.Id == id, cancellationToken);
        if (specialty is null)
        {
            return CatalogErrors.SpecialtyNotFound;
        }

        if (specialty.Version != request.Version)
        {
            return CatalogErrors.SpecialtyConflict;
        }

        var normalized = SearchText.Normalize(request.Name.Trim());
        if (await db.Specialties.AnyAsync(s => s.Id != id && s.NormalizedName == normalized, cancellationToken))
        {
            return CatalogErrors.SpecialtyDuplicate;
        }

        specialty.Update(request.Name, request.Description, request.Icon, request.DefaultMinutes, request.IsActive);
        await db.SaveChangesAsync(cancellationToken);
        var count = await db.Offerings.CountAsync(o => o.SpecialtyId == id, cancellationToken);
        return ToResponse(specialty, count);
    }

    private static SpecialtyResponse ToResponse(Specialty s, int count) =>
        new(s.Id, s.Name, s.Description, s.Icon, s.DefaultMinutes, s.IsActive, count, s.Version);
}
