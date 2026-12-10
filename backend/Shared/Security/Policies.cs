namespace Clinica.Shared.Security;

public static class Policies
{
    public const string Patient = "patient";
    public const string Specialist = "specialist";
    public const string Admin = "admin";
    public const string Staff = "staff";
    public const string PatientOrAdmin = "patient-or-admin";
}
