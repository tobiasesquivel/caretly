namespace Clinica.Features.Identity.Credentials;

internal sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword);
