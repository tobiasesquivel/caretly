namespace Clinica.Shared.Paging;

public sealed record Page<T>(IReadOnlyList<T> Items, string? NextCursor, int Total);
