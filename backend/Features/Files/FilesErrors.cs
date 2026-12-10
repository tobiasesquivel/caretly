namespace Clinica.Features.Files;

internal static class FilesErrors
{
    public static readonly Error TooLarge = Error.Validation("File.TooLarge", "The image must be 2 MB or smaller.");
    public static readonly Error NotAnImage = Error.Validation("File.NotAnImage", "The file must be a JPEG, PNG or WebP image.");
    public static readonly Error Empty = Error.Validation("File.Empty", "The file is empty.");
}
