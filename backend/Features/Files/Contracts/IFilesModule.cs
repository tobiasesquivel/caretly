namespace Clinica.Features.Files.Contracts;

public interface IFilesModule
{
    Task<ErrorOr<Guid>> SaveImageAsync(IFormFile file, CancellationToken cancellationToken);

    Task<ErrorOr<Guid>> SaveImageAsync(byte[] content, CancellationToken cancellationToken);

    Task DeleteAsync(Guid? fileId, CancellationToken cancellationToken);
}
