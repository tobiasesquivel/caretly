using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;

namespace Clinica.Features.Identity.Access;

internal sealed class VerificationCodes(IdentityDbContext db, TimeProvider time)
{
    public async Task<ErrorOr<string>> IssueAsync(Guid accountId, CodePurpose purpose, CancellationToken cancellationToken)
    {
        var now = time.GetUtcNow();
        var cooldownStart = now - VerificationCode.ResendCooldown;
        if (await db.VerificationCodes.AnyAsync(c => c.AccountId == accountId && c.Purpose == purpose && c.CreatedAt > cooldownStart, cancellationToken))
        {
            return IdentityErrors.ResendTooSoon;
        }

        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6", CultureInfo.InvariantCulture);
        db.VerificationCodes.Add(VerificationCode.Issue(accountId, purpose, Hash(accountId, code), now));
        return code;
    }

    public async Task<bool> TryConsumeAsync(Guid accountId, CodePurpose purpose, string code, CancellationToken cancellationToken)
    {
        var now = time.GetUtcNow();
        var latest = await db.VerificationCodes
            .Where(c => c.AccountId == accountId && c.Purpose == purpose)
            .OrderByDescending(c => c.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);
        if (latest is null || !latest.IsUsable(now))
        {
            return false;
        }

        if (!CryptographicOperations.FixedTimeEquals(latest.CodeHash, Hash(accountId, code.Trim())))
        {
            latest.RecordAttempt();
            return false;
        }

        latest.Consume(now);
        return true;
    }

    private static byte[] Hash(Guid accountId, string code) =>
        SHA256.HashData(Encoding.UTF8.GetBytes($"{accountId:N}:{code}"));
}
