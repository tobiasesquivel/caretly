using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Persistence;

internal sealed class RecordFieldConfiguration : IEntityTypeConfiguration<RecordField>
{
    public void Configure(EntityTypeBuilder<RecordField> builder)
    {
        builder.ToTable("record_fields");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Label).HasMaxLength(60);
        builder.Property(x => x.Kind).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Unit).HasMaxLength(16);
    }
}
