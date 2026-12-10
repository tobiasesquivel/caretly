namespace Clinica.Features.Identity;

internal static class IdentityErrors
{
    public static readonly Error InvalidCredentials = Error.Unauthorized("Auth.InvalidCredentials", "Email or password is wrong.");
    public static readonly Error EmailNotVerified = Error.Forbidden("Auth.EmailNotVerified", "Confirm your email before signing in.");
    public static readonly Error PendingApproval = Error.Forbidden("Auth.PendingApproval", "An administrator still has to approve your account.");
    public static readonly Error Disabled = Error.Forbidden("Auth.Disabled", "This account is disabled. Contact the clinic.");
    public static readonly Error Locked = Error.Custom(429, "Auth.Locked", "Too many failed attempts. Try again in 5 minutes.");
    public static readonly Error InvalidCode = Error.Validation("Auth.InvalidCode", "The code is wrong or expired.");
    public static readonly Error ResendTooSoon = Error.Custom(429, "Auth.ResendTooSoon", "Wait a few seconds before asking for another code.");
    public static readonly Error WrongPassword = Error.Validation("Auth.WrongPassword", "Your current password is wrong.");
    public static readonly Error EmailTaken = Error.Conflict("Auth.EmailTaken", "There is already an account with that email.");
    public static readonly Error NationalIdTaken = Error.Conflict("Auth.NationalIdTaken", "There is already an account with that ID number.");
    public static readonly Error RegistrationClosed = Error.Forbidden("Auth.RegistrationClosed", "The clinic is not accepting new accounts of this kind.");
    public static readonly Error CaptchaFailed = Error.Validation("Captcha.Invalid", "The security answer is wrong. Try a new one.");
    public static readonly Error InsuranceNotFound = Error.Validation("Insurance.NotFound", "Choose a valid health insurance.");
    public static readonly Error ImageRequired = Error.Validation("Account.ImageRequired", "Profile images are required.");
    public static readonly Error UserNotFound = Error.NotFound("Account.NotFound", "The user does not exist.");
    public static readonly Error AccountConflict = Error.Conflict("Account.Conflict", "Your profile changed in another window. Reload and try again.");
    public static readonly Error CannotChangeSelf = Error.Validation("Account.CannotChangeSelf", "You cannot disable your own account.");
    public static readonly Error InvalidSlot = Error.Validation("Account.InvalidSlot", "This account has no image in that slot.");
    public static readonly Error DemoDisabled = Error.NotFound("Demo.Disabled", "Demo mode is off.");
}
