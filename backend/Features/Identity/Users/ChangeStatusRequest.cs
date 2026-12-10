using Clinica.Features.Identity.Contracts;

namespace Clinica.Features.Identity.Users;

internal sealed record ChangeStatusRequest(AccountStatus Status);
