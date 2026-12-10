namespace Clinica.Features.Identity.Verification;

internal sealed record CodeRequest(string Email, string Code);
