using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Persistence;

internal sealed class ScheduleConfiguration : IEntityTypeConfiguration<Schedule>
{
    public void Configure(EntityTypeBuilder<Schedule> builder)
    {
        builder.ToTable("schedules");
        builder.HasKey(x => x.SpecialistId);
        builder.Property(x => x.SpecialistId).ValueGeneratedNever();
        builder.Property(x => x.Windows).HasJsonConversion();
        builder.Property(x => x.TimeOff).HasJsonConversion();
    }
}
