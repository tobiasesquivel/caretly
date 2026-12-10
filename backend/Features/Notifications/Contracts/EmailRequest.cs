namespace Clinica.Features.Notifications.Contracts;

public sealed record EmailRequest(
    string To,
    string Language,
    EmailTemplate Template,
    IReadOnlyDictionary<string, string> Values);
