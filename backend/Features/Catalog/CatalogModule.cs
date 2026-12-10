using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Catalog.Domain;
using Clinica.Features.Catalog.Persistence;
using Clinica.Features.Clinic.Contracts;

namespace Clinica.Features.Catalog;

internal sealed class CatalogModule(CatalogDbContext db, IClinicModule clinic, TimeProvider time) : ICatalogModule
{
    public const int MaxSpecialties = 8;

    public async Task<ErrorOr<Success>> SetOfferingsAsync(Guid specialistId, IReadOnlyList<OfferingInput> items, CancellationToken cancellationToken)
    {
        if (items.Count == 0)
        {
            return CatalogErrors.NoSpecialties;
        }

        if (items.Count > MaxSpecialties)
        {
            return CatalogErrors.TooManySpecialties;
        }

        var rules = await clinic.GetRulesAsync(cancellationToken);
        var requestedIds = items.Where(i => i.SpecialtyId is not null).Select(i => i.SpecialtyId!.Value).ToList();
        var known = await db.Specialties.Where(s => requestedIds.Contains(s.Id)).ToDictionaryAsync(s => s.Id, cancellationToken);
        var newNames = items.Where(i => i.SpecialtyId is null && !string.IsNullOrWhiteSpace(i.NewName)).Select(i => SearchText.Normalize(i.NewName!.Trim())).ToList();
        var byName = await db.Specialties.Where(s => newNames.Contains(s.NormalizedName)).ToDictionaryAsync(s => s.NormalizedName, cancellationToken);

        var desired = new Dictionary<Guid, int>();
        foreach (var item in items)
        {
            Specialty? specialty;
            if (item.SpecialtyId is { } id)
            {
                if (!known.TryGetValue(id, out specialty) || !specialty.IsActive)
                {
                    return CatalogErrors.SpecialtyNotFound;
                }
            }
            else if (!string.IsNullOrWhiteSpace(item.NewName))
            {
                var name = item.NewName.Trim();
                var normalized = SearchText.Normalize(name);
                if (!byName.TryGetValue(normalized, out specialty))
                {
                    specialty = Specialty.Create(name, null, "stethoscope", Math.Max(rules.MinAppointmentMinutes, 30), time.GetUtcNow());
                    db.Specialties.Add(specialty);
                    byName[normalized] = specialty;
                }
            }
            else
            {
                return CatalogErrors.SpecialtyNotFound;
            }

            var minutes = item.Minutes ?? Math.Max(specialty.DefaultMinutes, rules.MinAppointmentMinutes);
            if (minutes < rules.MinAppointmentMinutes || minutes > 240 || minutes % 5 != 0)
            {
                return CatalogErrors.InvalidMinutes;
            }

            desired[specialty.Id] = minutes;
        }

        var current = await db.Offerings.Where(o => o.SpecialistId == specialistId).ToListAsync(cancellationToken);
        foreach (var offering in current)
        {
            if (desired.TryGetValue(offering.SpecialtyId, out var minutes))
            {
                offering.Minutes = minutes;
                desired.Remove(offering.SpecialtyId);
            }
            else
            {
                db.Offerings.Remove(offering);
            }
        }

        foreach (var (specialtyId, minutes) in desired)
        {
            db.Offerings.Add(SpecialistOffering.Create(specialistId, specialtyId, minutes));
        }

        await db.SaveChangesAsync(cancellationToken);
        return Result.Success;
    }

    public async Task<IReadOnlyDictionary<Guid, IReadOnlyList<OfferingInfo>>> GetOfferingsAsync(IReadOnlyCollection<Guid> specialistIds, CancellationToken cancellationToken)
    {
        if (specialistIds.Count == 0)
        {
            return new Dictionary<Guid, IReadOnlyList<OfferingInfo>>();
        }

        var rows = await (
            from o in db.Offerings.AsNoTracking()
            join s in db.Specialties.AsNoTracking() on o.SpecialtyId equals s.Id
            where specialistIds.Contains(o.SpecialistId)
            orderby s.Name
            select new { o.SpecialistId, Info = new OfferingInfo(s.Id, s.Name, s.Icon, o.Minutes) })
            .ToListAsync(cancellationToken);

        return rows
            .GroupBy(r => r.SpecialistId)
            .ToDictionary(g => g.Key, g => (IReadOnlyList<OfferingInfo>)[.. g.Select(r => r.Info)]);
    }

    public async Task<OfferingInfo?> GetOfferingAsync(Guid specialistId, Guid specialtyId, CancellationToken cancellationToken) =>
        await (
            from o in db.Offerings.AsNoTracking()
            join s in db.Specialties.AsNoTracking() on o.SpecialtyId equals s.Id
            where o.SpecialistId == specialistId && o.SpecialtyId == specialtyId && s.IsActive
            select new OfferingInfo(s.Id, s.Name, s.Icon, o.Minutes))
            .FirstOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyDictionary<Guid, string>> GetInsuranceNamesAsync(IReadOnlyCollection<Guid> insuranceIds, CancellationToken cancellationToken) =>
        insuranceIds.Count == 0
            ? new Dictionary<Guid, string>()
            : await db.Insurances.AsNoTracking()
                .Where(i => insuranceIds.Contains(i.Id))
                .ToDictionaryAsync(i => i.Id, i => i.Name, cancellationToken);

    public async Task<IReadOnlyList<Guid>> ListActiveInsuranceIdsAsync(CancellationToken cancellationToken) =>
        await db.Insurances.AsNoTracking().Where(i => i.IsActive).OrderBy(i => i.Name).Select(i => i.Id).ToListAsync(cancellationToken);

    public Task<bool> IsInsuranceActiveAsync(Guid insuranceId, CancellationToken cancellationToken) =>
        db.Insurances.AnyAsync(i => i.Id == insuranceId && i.IsActive, cancellationToken);
}
