using Clinica.Features.Identity.Contracts;

namespace Clinica.Features.Identity;

internal sealed record RegistrationResponse(AccountStatus Status, string Email, MeResponse? Me);
