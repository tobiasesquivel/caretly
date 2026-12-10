using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Persistence;

internal sealed class AppointmentConfiguration : IEntityTypeConfiguration<Appointment>
{
    public const string SpecialistSlotIndex = "ux_appointments_specialist_slot";
    public const string PatientSlotIndex = "ux_appointments_patient_slot";
    private const string ActiveFilter = "status IN ('Pending', 'Accepted', 'Completed')";

    public void Configure(EntityTypeBuilder<Appointment> builder)
    {
        builder.ToTable("appointments");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.PatientName).HasMaxLength(130);
        builder.Property(x => x.SpecialistName).HasMaxLength(130);
        builder.Property(x => x.SpecialtyName).HasMaxLength(60);
        builder.Property(x => x.SpecialtyIcon).HasMaxLength(24);
        builder.Property(x => x.Review).HasMaxLength(4000);
        builder.Property(x => x.Cancellation).HasJsonConversion();
        builder.Property(x => x.Rejection).HasJsonConversion();
        builder.Property(x => x.Record).HasJsonConversion();
        builder.Property(x => x.Rating).HasJsonConversion();
        builder.Property(x => x.Survey).HasJsonConversion();
        builder.HasIndex(x => new { x.SpecialistId, x.StartsAt }).HasDatabaseName(SpecialistSlotIndex).IsUnique().HasFilter(ActiveFilter);
        builder.HasIndex(x => new { x.PatientId, x.StartsAt }).HasDatabaseName(PatientSlotIndex).IsUnique().HasFilter(ActiveFilter);
        builder.HasIndex(x => new { x.StartsAt, x.Id });
        builder.HasIndex(x => new { x.Status, x.StartsAt });
        builder.HasIndex(x => x.CreatedAt);
        builder.HasIndex(x => x.SearchText).HasMethod("gin").HasOperators("gin_trgm_ops");
    }
}
