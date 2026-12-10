using System.Security.Cryptography;
using System.Text;

namespace Clinica.Infrastructure.Security;

public sealed class CsrfMiddleware(RequestDelegate next)
{
    public const string CookieName = "XSRF-TOKEN";
    public const string HeaderName = "X-XSRF-TOKEN";

    public async Task InvokeAsync(HttpContext context)
    {
        var request = context.Request;
        if (!request.Path.StartsWithSegments("/api", StringComparison.OrdinalIgnoreCase))
        {
            await next(context);
            return;
        }

        var cookie = request.Cookies[CookieName];
        if (HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method) || HttpMethods.IsOptions(request.Method))
        {
            if (string.IsNullOrEmpty(cookie))
            {
                Issue(context);
            }

            await next(context);
            return;
        }

        var header = request.Headers[HeaderName].ToString();
        if (string.IsNullOrEmpty(cookie)
            || string.IsNullOrEmpty(header)
            || !CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(cookie), Encoding.UTF8.GetBytes(header)))
        {
            Issue(context);
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            await context.Response.WriteAsJsonAsync(
                new { status = 403, title = "Security token missing or expired. Try again.", code = "Csrf.Invalid" },
                options: null,
                contentType: "application/problem+json",
                cancellationToken: context.RequestAborted);
            return;
        }

        await next(context);
    }

    private static void Issue(HttpContext context) =>
        context.Response.Cookies.Append(
            CookieName,
            Convert.ToHexString(RandomNumberGenerator.GetBytes(32)),
            new CookieOptions
            {
                HttpOnly = false,
                Secure = context.Request.IsHttps,
                SameSite = SameSiteMode.Strict,
                Path = "/",
                IsEssential = true,
            });
}
