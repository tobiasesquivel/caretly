namespace Clinica.Features.Scheduling.Booking;

internal sealed record BookAppointmentRequest(Guid SpecialistId, Guid SpecialtyId, DateTimeOffset StartsAt, Guid? PatientId, CaptchaAnswer? Captcha);
