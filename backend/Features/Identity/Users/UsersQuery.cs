namespace Clinica.Features.Identity.Users;

internal sealed record UsersQuery(string? Role, string? Status, string? Q, string? Cursor, int? Limit, string? Format);
