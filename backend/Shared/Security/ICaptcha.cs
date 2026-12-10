namespace Clinica.Shared.Security;

public interface ICaptcha
{
    CaptchaChallenge Create();

    bool Verify(string? token, string? answer);
}
