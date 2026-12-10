namespace Clinica.Features.Scheduling.Domain;

internal sealed record Rating(int Stars, string? Comment, DateTimeOffset At);
