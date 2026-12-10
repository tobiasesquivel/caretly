namespace Clinica.Features.Scheduling.Appointments;

internal sealed record StatusCounts(int Pending, int Accepted, int Completed, int Cancelled, int Rejected, int NoShow);
