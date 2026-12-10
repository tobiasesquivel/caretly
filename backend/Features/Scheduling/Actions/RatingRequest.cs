namespace Clinica.Features.Scheduling.Actions;

internal sealed record RatingRequest(int Stars, string? Comment, int Version);
