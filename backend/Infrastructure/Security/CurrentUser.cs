using System.Security.Claims;
using Clinica.Shared.Security;

namespace Clinica.Infrastructure.Security;

internal sealed class CurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    private ClaimsPrincipal? Principal => accessor.HttpContext?.User;

    public bool IsAuthenticated => Principal?.Identity?.IsAuthenticated == true;

    public Guid Id =>
        Guid.TryParse(Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
            ? id
            : throw new InvalidOperationException("No authenticated user.");

    public Role Role =>
        Enum.TryParse<Role>(Principal?.FindFirstValue(ClaimTypes.Role), ignoreCase: true, out var role)
            ? role
            : throw new InvalidOperationException("No authenticated user.");

    public string? IpAddress => accessor.HttpContext?.Connection.RemoteIpAddress?.ToString();

    public string? UserAgent
    {
        get
        {
            var value = accessor.HttpContext?.Request.Headers.UserAgent.ToString();
            return string.IsNullOrEmpty(value) ? null : value.Length > 400 ? value[..400] : value;
        }
    }
}
