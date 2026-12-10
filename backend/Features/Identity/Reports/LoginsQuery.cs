namespace Clinica.Features.Identity.Reports;

internal sealed record LoginsQuery(DateOnly? From, DateOnly? To, string? Cursor, int? Limit, string? Format);
