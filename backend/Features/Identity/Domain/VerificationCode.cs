namespace Clinica.Features.Identity.Domain;

internal sealed class VerificationCode
{
    public const int MaxAttempts = 5;
    public static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(15);
    public static readonly TimeSpan ResendCooldown = TimeSpan.FromSeconds(30);

    private VerificationCode()
    {
    }

    public Guid Id { get; private set; }

    public Guid AccountId { get; private set; }

    public CodePurpose Purpose { get; private set; }

    public byte[] CodeHash { get; private set; } = [];

    public int Attempts { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset ExpiresAt { get; private set; }

    public DateTimeOffset? ConsumedAt { get; private set; }

    public static VerificationCode Issue(Guid accountId, CodePurpose purpose, byte[] codeHash, DateTimeOffset now) => new()
    {
        Id = Guid.CreateVersion7(),
        AccountId = accountId,
        Purpose = purpose,
        CodeHash = codeHash,
        CreatedAt = now,
        ExpiresAt = now.Add(Lifetime),
    };

    public bool IsUsable(DateTimeOffset now) => ConsumedAt is null && ExpiresAt > now && Attempts < MaxAttempts;

    public void RecordAttempt() => Attempts++;

    public void Consume(DateTimeOffset now) => ConsumedAt = now;
}
