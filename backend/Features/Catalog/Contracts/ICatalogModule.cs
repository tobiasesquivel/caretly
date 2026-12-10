namespace Clinica.Features.Catalog.Contracts;

public interface ICatalogModule
{
    Task<ErrorOr<Success>> SetOfferingsAsync(Guid specialistId, IReadOnlyList<OfferingInput> items, CancellationToken cancellationToken);

    Task<IReadOnlyDictionary<Guid, IReadOnlyList<OfferingInfo>>> GetOfferingsAsync(IReadOnlyCollection<Guid> specialistIds, CancellationToken cancellationToken);

    Task<OfferingInfo?> GetOfferingAsync(Guid specialistId, Guid specialtyId, CancellationToken cancellationToken);

    Task<IReadOnlyDictionary<Guid, string>> GetInsuranceNamesAsync(IReadOnlyCollection<Guid> insuranceIds, CancellationToken cancellationToken);

    Task<IReadOnlyList<Guid>> ListActiveInsuranceIdsAsync(CancellationToken cancellationToken);

    Task<bool> IsInsuranceActiveAsync(Guid insuranceId, CancellationToken cancellationToken);
}
