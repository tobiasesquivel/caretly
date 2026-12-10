namespace Clinica.Features.Scheduling.Appointments;

internal sealed record AppointmentSummaryResponse(StatusCounts Counts, AppointmentResponse? Next, int NeedsAttention);
