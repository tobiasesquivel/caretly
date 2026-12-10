namespace Clinica.Shared.Security;

public interface ICurrentUser
{
    bool IsAuthenticated { get; }

    Guid Id { get; }

    Role Role { get; }

    string? IpAddress { get; }

    string? UserAgent { get; }
}
