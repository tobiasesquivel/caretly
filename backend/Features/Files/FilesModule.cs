using Clinica.Features.Files.Contracts;
using Clinica.Features.Files.Domain;
using Clinica.Features.Files.Persistence;

namespace Clinica.Features.Files;

internal sealed class FilesModule(FilesDbContext db, TimeProvider time) : IFilesModule
{
    public async Task<ErrorOr<Guid>> SaveImageAsync(IFormFile file, CancellationToken cancellationToken)
    {
        if (file.Length == 0)
        {
            return FilesErrors.Empty;
        }

        if (file.Length > ImageSignature.MaxBytes)
        {
            return FilesErrors.TooLarge;
        }

        using var stream = new MemoryStream((int)file.Length);
        await file.CopyToAsync(stream, cancellationToken);
        return await SaveImageAsync(stream.ToArray(), cancellationToken);
    }

    public async Task<ErrorOr<Guid>> SaveImageAsync(byte[] content, CancellationToken cancellationToken)
    {
        if (content.Length == 0)
        {
            return FilesErrors.Empty;
        }

        if (content.Length > ImageSignature.MaxBytes)
        {
            return FilesErrors.TooLarge;
        }

        if (ImageSignature.Detect(content) is not { } contentType)
        {
            return FilesErrors.NotAnImage;
        }

        var stored = StoredFile.Create(content, contentType, time.GetUtcNow());
        db.Files.Add(stored);
        await db.SaveChangesAsync(cancellationToken);
        return stored.Id;
    }

    public async Task DeleteAsync(Guid? fileId, CancellationToken cancellationToken)
    {
        if (fileId is { } id)
        {
            await db.Files.Where(f => f.Id == id).ExecuteDeleteAsync(cancellationToken);
        }
    }
}
