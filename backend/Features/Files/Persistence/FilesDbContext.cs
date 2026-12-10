using Clinica.Features.Files.Domain;

namespace Clinica.Features.Files.Persistence;

internal sealed class FilesDbContext(DbContextOptions<FilesDbContext> options, DbSession session)
    : ModuleDbContext(options, session)
{
    public const string SchemaName = "files";

    public override string Schema => SchemaName;

    public DbSet<StoredFile> Files => Set<StoredFile>();
}
