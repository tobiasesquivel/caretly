using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Identity.Domain;

namespace Clinica.Features.Identity.Profile;

internal sealed class ProfileReader(ICatalogModule catalog, IClinicModule clinic, TimeProvider time)
{
    public async Task<ProfileResponse> ReadAsync(Account a, CancellationToken cancellationToken)
    {
        var offerings = a.Role == Role.Specialist ? await catalog.GetOfferingsAsync([a.Id], cancellationToken) : null;
        var insurance = a.InsuranceId is { } insuranceId ? await catalog.GetInsuranceNamesAsync([insuranceId], cancellationToken) : null;
        var today = (await clinic.GetRulesAsync(cancellationToken)).Today(time);
        var age = today.Year - a.BirthDate.Year - (today < a.BirthDate.AddYears(today.Year - a.BirthDate.Year) ? 1 : 0);
        return new ProfileResponse(
            a.Id,
            a.Role,
            a.Status,
            a.Email,
            a.FirstName,
            a.LastName,
            a.FullName,
            a.NationalId,
            a.BirthDate,
            age,
            a.Phone,
            FileUrl.For(a.AvatarFileId),
            FileUrl.For(a.SecondImageFileId),
            a.InsuranceId is { } id && insurance is not null && insurance.TryGetValue(id, out var name) ? new InsuranceRef(id, name) : null,
            a.InsuranceNumber,
            a.Bio,
            offerings?.GetValueOrDefault(a.Id) ?? [],
            a.CreatedAt,
            a.LastLoginAt,
            a.Version);
    }
}
