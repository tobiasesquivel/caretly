namespace Clinica.Shared.Security;

public sealed record CaptchaChallenge(string Token, string Question);
