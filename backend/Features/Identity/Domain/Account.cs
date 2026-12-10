using Clinica.Features.Identity.Contracts;

namespace Clinica.Features.Identity.Domain;

internal sealed class Account : IVersioned
{
    public const int MaxFailedLogins = 5;
    public static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(5);

    private Account()
    {
    }

    public Guid Id { get; private set; }

    public string Email { get; private set; } = string.Empty;

    public string PasswordHash { get; private set; } = string.Empty;

    public Role Role { get; private set; }

    public AccountStatus Status { get; private set; }

    public string Language { get; private set; } = "es";

    public string FirstName { get; private set; } = string.Empty;

    public string LastName { get; private set; } = string.Empty;

    public string NationalId { get; private set; } = string.Empty;

    public DateOnly BirthDate { get; private set; }

    public string? Phone { get; private set; }

    public Guid? AvatarFileId { get; private set; }

    public Guid? SecondImageFileId { get; private set; }

    public Guid? InsuranceId { get; private set; }

    public string? InsuranceNumber { get; private set; }

    public string? Bio { get; private set; }

    public int FailedLogins { get; private set; }

    public DateTimeOffset? LockedUntil { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset? EmailVerifiedAt { get; private set; }

    public DateTimeOffset? LastLoginAt { get; private set; }

    public string SearchText { get; private set; } = string.Empty;

    public int Version { get; private set; }

    public string FullName => $"{FirstName} {LastName}";

    public static Account Create(NewAccount data, string passwordHash, AccountStatus status, DateTimeOffset now)
    {
        var account = new Account
        {
            Id = data.Id ?? Guid.CreateVersion7(),
            Email = NormalizeEmail(data.Email),
            PasswordHash = passwordHash,
            Role = data.Role,
            Status = status,
            Language = data.Language,
            FirstName = data.FirstName.Trim(),
            LastName = data.LastName.Trim(),
            NationalId = data.NationalId.Trim(),
            BirthDate = data.BirthDate,
            Phone = data.Phone?.Trim(),
            AvatarFileId = data.AvatarFileId,
            SecondImageFileId = data.SecondImageFileId,
            InsuranceId = data.Role == Role.Patient ? data.InsuranceId : null,
            InsuranceNumber = data.Role == Role.Patient ? data.InsuranceNumber?.Trim() : null,
            Bio = data.Role == Role.Specialist ? data.Bio?.Trim() : null,
            CreatedAt = now,
            EmailVerifiedAt = status == AccountStatus.PendingVerification ? null : now,
        };
        account.RefreshSearchText();
        return account;
    }

    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    public bool IsLocked(DateTimeOffset now) => LockedUntil is { } until && until > now;

    public void RecordFailedLogin(DateTimeOffset now)
    {
        FailedLogins++;
        if (FailedLogins >= MaxFailedLogins)
        {
            LockedUntil = now.Add(LockoutDuration);
            FailedLogins = 0;
        }
    }

    public void RecordLogin(DateTimeOffset now)
    {
        FailedLogins = 0;
        LockedUntil = null;
        LastLoginAt = now;
    }

    public void ChangePassword(string passwordHash) => PasswordHash = passwordHash;

    public void ChangeLanguage(string language) => Language = language;

    public void VerifyEmail(bool requireApproval, DateTimeOffset now)
    {
        EmailVerifiedAt = now;
        Status = Role == Role.Specialist && requireApproval ? AccountStatus.PendingApproval : AccountStatus.Active;
    }

    public void SetStatus(AccountStatus status)
    {
        if (status == AccountStatus.Active && EmailVerifiedAt is null)
        {
            EmailVerifiedAt = CreatedAt;
        }

        Status = status;
    }

    public bool UpdateProfile(string firstName, string lastName, string? phone, DateOnly birthDate, Guid? insuranceId, string? insuranceNumber, string? bio)
    {
        var renamed = FirstName != firstName.Trim() || LastName != lastName.Trim();
        FirstName = firstName.Trim();
        LastName = lastName.Trim();
        Phone = string.IsNullOrWhiteSpace(phone) ? null : phone.Trim();
        BirthDate = birthDate;
        if (Role == Role.Patient)
        {
            InsuranceId = insuranceId;
            InsuranceNumber = string.IsNullOrWhiteSpace(insuranceNumber) ? null : insuranceNumber.Trim();
        }

        if (Role == Role.Specialist)
        {
            Bio = string.IsNullOrWhiteSpace(bio) ? null : bio.Trim();
        }

        RefreshSearchText();
        return renamed;
    }

    public Guid? ReplaceImage(ImageSlot slot, Guid fileId)
    {
        if (slot == ImageSlot.Avatar)
        {
            var previous = AvatarFileId;
            AvatarFileId = fileId;
            return previous;
        }

        var old = SecondImageFileId;
        SecondImageFileId = fileId;
        return old;
    }

    private void RefreshSearchText() =>
        SearchText = Clinica.Shared.Text.SearchText.Normalize(FirstName, LastName, Email, NationalId);
}
