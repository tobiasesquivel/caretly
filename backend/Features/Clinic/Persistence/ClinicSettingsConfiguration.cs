using Clinica.Features.Clinic.Domain;

namespace Clinica.Features.Clinic.Persistence;

internal sealed class ClinicSettingsConfiguration : IEntityTypeConfiguration<ClinicSettings>
{
    public void Configure(EntityTypeBuilder<ClinicSettings> builder)
    {
        builder.ToTable("settings");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Name).HasMaxLength(80);
        builder.Property(x => x.Tagline).HasMaxLength(140);
        builder.Property(x => x.BrandColor).HasMaxLength(7);
        builder.Property(x => x.Address).HasMaxLength(200);
        builder.Property(x => x.Phone).HasMaxLength(40);
        builder.Property(x => x.Email).HasMaxLength(254);
        builder.Property(x => x.Website).HasMaxLength(200);
        builder.Property(x => x.TimeZone).HasMaxLength(64);
        builder.Property(x => x.DefaultLanguage).HasMaxLength(2);
        builder.OwnsMany(x => x.OpeningHours, hours => hours.ToJson());
    }
}
