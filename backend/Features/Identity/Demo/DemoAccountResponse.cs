namespace Clinica.Features.Identity.Demo;

internal sealed record DemoAccountResponse(string Email, string Password, Role Role, string FullName, string? AvatarUrl);
