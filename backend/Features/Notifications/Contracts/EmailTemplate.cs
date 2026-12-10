namespace Clinica.Features.Notifications.Contracts;

public enum EmailTemplate
{
    VerificationCode,
    PasswordReset,
    AccountApproved,
    SpecialistPendingApproval,
    AppointmentRequested,
    AppointmentAccepted,
    AppointmentRejected,
    AppointmentCancelled,
    AppointmentReminder,
}
