namespace Clinica.Features.Clinic;

internal static class ClinicErrors
{
    public static readonly Error Conflict = Error.Conflict("Clinic.Conflict", "Someone else changed the clinic settings. Reload and try again.");
    public static readonly Error InvalidHours = Error.Validation("Clinic.InvalidHours", "Each open day needs an opening time before its closing time.");
}
