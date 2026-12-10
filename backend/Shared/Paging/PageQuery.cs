namespace Clinica.Shared.Paging;

public sealed record PageQuery(string? Cursor, int? Limit)
{
    public const int DefaultLimit = 20;
    public const int MaxLimit = 100;

    public int Take => Math.Clamp(Limit ?? DefaultLimit, 1, MaxLimit);
}
