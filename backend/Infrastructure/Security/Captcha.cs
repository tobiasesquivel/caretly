using System.Globalization;
using System.Security.Cryptography;
using Clinica.Shared.Security;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Caching.Memory;

namespace Clinica.Infrastructure.Security;

internal sealed class Captcha(IDataProtectionProvider protection, IMemoryCache usedTokens) : ICaptcha
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(5);
    private readonly ITimeLimitedDataProtector protector =
        protection.CreateProtector("captcha").ToTimeLimitedDataProtector();

    public CaptchaChallenge Create()
    {
        var a = RandomNumberGenerator.GetInt32(2, 10);
        var b = RandomNumberGenerator.GetInt32(1, 10);
        var subtract = RandomNumberGenerator.GetInt32(2) == 0 && a > b;
        var answer = subtract ? a - b : a + b;
        var nonce = Convert.ToHexString(RandomNumberGenerator.GetBytes(8));
        var token = protector.Protect($"{answer.ToString(CultureInfo.InvariantCulture)}:{nonce}", Lifetime);
        return new CaptchaChallenge(token, subtract ? $"{a} − {b}" : $"{a} + {b}");
    }

    public bool Verify(string? token, string? answer)
    {
        if (string.IsNullOrWhiteSpace(token) || string.IsNullOrWhiteSpace(answer))
        {
            return false;
        }

        string payload;
        try
        {
            payload = protector.Unprotect(token);
        }
        catch (CryptographicException)
        {
            return false;
        }

        var parts = payload.Split(':');
        if (parts.Length != 2 || parts[0] != answer.Trim())
        {
            return false;
        }

        var cacheKey = $"captcha:{parts[1]}";
        if (usedTokens.TryGetValue(cacheKey, out _))
        {
            return false;
        }

        usedTokens.Set(cacheKey, true, Lifetime);
        return true;
    }
}
