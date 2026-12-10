using Clinica.Features.Files.Domain;

namespace Clinica.Features.Files.Persistence;

internal sealed class StoredFileConfiguration : IEntityTypeConfiguration<StoredFile>
{
    public void Configure(EntityTypeBuilder<StoredFile> builder)
    {
        builder.ToTable("stored_files");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.ContentType).HasMaxLength(32);
    }
}
