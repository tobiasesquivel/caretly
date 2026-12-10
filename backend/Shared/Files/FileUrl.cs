namespace Clinica.Shared.Files;

public static class FileUrl
{
    public static string? For(Guid? fileId) => fileId is { } id ? $"/api/v1/files/{id}" : null;
}
