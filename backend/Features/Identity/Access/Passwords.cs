using Clinica.Features.Identity.Domain;
using Microsoft.AspNetCore.Identity;

namespace Clinica.Features.Identity.Access;

internal sealed class Passwords
{
    private readonly PasswordHasher<Account> hasher = new();

    public string Hash(string password) => hasher.HashPassword(null!, password);

    public (bool Valid, bool NeedsRehash) Verify(Account account, string password) =>
        hasher.VerifyHashedPassword(account, account.PasswordHash, password) switch
        {
            PasswordVerificationResult.Success => (true, false),
            PasswordVerificationResult.SuccessRehashNeeded => (true, true),
            _ => (false, false),
        };
}
