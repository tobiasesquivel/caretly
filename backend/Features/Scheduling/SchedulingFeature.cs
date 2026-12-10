using Clinica.Features.Scheduling.Actions;
using Clinica.Features.Scheduling.Appointments;
using Clinica.Features.Scheduling.Booking;
using Clinica.Features.Scheduling.Patients;
using Clinica.Features.Scheduling.Persistence;
using Clinica.Features.Scheduling.RecordFields;
using Clinica.Features.Scheduling.Reminders;
using Clinica.Features.Scheduling.Reports;
using Clinica.Features.Scheduling.Schedules;
using Clinica.Features.Scheduling.Slots;

namespace Clinica.Features.Scheduling;

internal sealed class SchedulingFeature : IFeature
{
    public void AddServices(IServiceCollection services, IConfiguration configuration)
    {
        services.AddModuleDbContext<SchedulingDbContext>(SchedulingDbContext.SchemaName);
        services.AddScoped<AppointmentReader>();
        services.AddScoped<AppointmentNotices>();
        services.AddScoped<SlotFinder>();
        services.AddScoped<AppointmentReminders>();
        if (configuration.GetValue("Scheduling:RemindersEnabled", true))
        {
            services.AddHostedService<ReminderWorker>();
        }
    }

    public void MapEndpoints(IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api/v1");
        var appointments = api.MapGroup("/appointments").WithTags("Appointments").RequireAuthorization();
        AppointmentsEndpoints.Map(appointments);
        BookAppointmentEndpoint.Map(appointments);
        AppointmentActionsEndpoints.Map(appointments);
        SchedulesEndpoints.Map(api);
        SlotsEndpoint.Map(api);
        PatientsEndpoints.Map(api);
        RecordFieldsEndpoints.Map(api);
        ReportsEndpoint.Map(api);
    }
}
