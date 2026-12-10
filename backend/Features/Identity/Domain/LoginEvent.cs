namespace Clinica.Features.Identity.Domain;

internal sealed class LoginEvent
{
    private LoginEvent()
    {
    }

    public Guid Id { get; private set; }

    public DateTimeOffset OccurredAt { get; private set; }

    public Guid? AccountId { get; private set; }

    public string Email { get; private set; } = string.Empty;

    public string? FullName { get; private set; }

    public Role? Role { get; private set; }

    public bool Succeeded { get; private set; }

    public string? FailureCode { get; private set; }

    public string? IpAddress { get; private set; }

    public string? UserAgent { get; private set; }

    public static LoginEvent Record(string email, Account? account, bool succeeded, string? failureCode, string? ip, string? userAgent, DateTimeOffset now) => new()
    {
        Id = Guid.CreateVersion7(),
        OccurredAt = now,
        AccountId = account?.Id,
        Email = email.Length > 254 ? email[..254] : email,
        FullName = account?.FullName,
        Role = account?.Role,
        Succeeded = succeeded,
        FailureCode = failureCode,
        IpAddress = ip,
        UserAgent = userAgent,
    };
}
