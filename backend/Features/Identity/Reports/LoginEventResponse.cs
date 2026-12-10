namespace Clinica.Features.Identity.Reports;

internal sealed record LoginEventResponse(
    Guid Id,
    DateTimeOffset OccurredAt,
    string Email,
    string? FullName,
    Role? Role,
    bool Succeeded,
    string? FailureCode,
    string? IpAddress,
    string? UserAgent);
