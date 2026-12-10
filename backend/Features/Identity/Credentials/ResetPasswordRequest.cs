namespace Clinica.Features.Identity.Credentials;

internal sealed record ResetPasswordRequest(string Email, string Code, string NewPassword);
