using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;

namespace Clinica.Features.Identity.Access;

internal static class SessionTokens
{
    public static (string Token, byte[] Hash) Generate()
    {
        var token = Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));
        return (token, Hash(token));
    }

    public static byte[] Hash(string token) => SHA256.HashData(Encoding.UTF8.GetBytes(token));
}
