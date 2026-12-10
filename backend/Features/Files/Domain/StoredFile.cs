namespace Clinica.Features.Files.Domain;

internal sealed class StoredFile
{
    private StoredFile()
    {
    }

    public Guid Id { get; private set; }

    public string ContentType { get; private set; } = string.Empty;

    public byte[] Content { get; private set; } = [];

    public int Size { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static StoredFile Create(byte[] content, string contentType, DateTimeOffset now) => new()
    {
        Id = Guid.CreateVersion7(),
        Content = content,
        ContentType = contentType,
        Size = content.Length,
        CreatedAt = now,
    };
}
