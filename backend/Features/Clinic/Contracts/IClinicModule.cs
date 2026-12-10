namespace Clinica.Features.Clinic.Contracts;

public interface IClinicModule
{
    Task<ClinicRules> GetRulesAsync(CancellationToken cancellationToken);
}
