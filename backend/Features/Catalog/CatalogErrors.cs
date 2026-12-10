namespace Clinica.Features.Catalog;

internal static class CatalogErrors
{
    public static readonly Error SpecialtyNotFound = Error.NotFound("Specialty.NotFound", "The specialty does not exist.");
    public static readonly Error SpecialtyConflict = Error.Conflict("Specialty.Conflict", "Someone else changed this specialty. Reload and try again.");
    public static readonly Error SpecialtyDuplicate = Error.Conflict("Specialty.Duplicate", "A specialty with that name already exists.");
    public static readonly Error InsuranceNotFound = Error.NotFound("Insurance.NotFound", "The health insurance does not exist.");
    public static readonly Error InsuranceConflict = Error.Conflict("Insurance.Conflict", "Someone else changed this health insurance. Reload and try again.");
    public static readonly Error InsuranceDuplicate = Error.Conflict("Insurance.Duplicate", "A health insurance with that name already exists.");
    public static readonly Error NoSpecialties = Error.Validation("Specialist.NoSpecialties", "Choose at least one specialty.");
    public static readonly Error TooManySpecialties = Error.Validation("Specialist.TooManySpecialties", "A specialist can offer up to 8 specialties.");
    public static readonly Error InvalidMinutes = Error.Validation("Specialist.InvalidMinutes", "Appointment length must be between the clinic minimum and 240 minutes, in steps of 5.");
}
