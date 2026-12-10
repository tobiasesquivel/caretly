namespace Clinica.Features.Identity.Domain;

internal sealed class Session
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromDays(14);
    public static readonly TimeSpan RefreshAfter = TimeSpan.FromHours(1);

    private Session()
    {
    }

    public Guid Id { get; private set; }

    public Guid AccountId { get; private set; }

    public byte[] TokenHash { get; private set; } = [];

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset LastSeenAt { get; private set; }

    public DateTimeOffset ExpiresAt { get; private set; }

    public string? IpAddress { get; private set; }

    public string? UserAgent { get; private set; }

    public static Session Open(Guid accountId, byte[] tokenHash, string? ip, string? userAgent, DateTimeOffset now) => new()
    {
        Id = Guid.CreateVersion7(),
        AccountId = accountId,
        TokenHash = tokenHash,
        CreatedAt = now,
        LastSeenAt = now,
        ExpiresAt = now.Add(Lifetime),
        IpAddress = ip,
        UserAgent = userAgent,
    };
}
