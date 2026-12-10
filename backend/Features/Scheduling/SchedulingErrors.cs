namespace Clinica.Features.Scheduling;

internal static class SchedulingErrors
{
    public static readonly Error NotFound = Error.NotFound("Appointment.NotFound", "The appointment does not exist.");
    public static readonly Error Conflict = Error.Conflict("Appointment.Conflict", "This appointment changed in another window. Reload and try again.");
    public static readonly Error ActionNotAllowed = Error.Conflict("Appointment.ActionNotAllowed", "This action is no longer available for this appointment.");
    public static readonly Error TooLateToCancel = Error.Validation("Appointment.TooLateToCancel", "It is too late to cancel this appointment online. Call the clinic.");
    public static readonly Error NotStartedYet = Error.Validation("Appointment.NotStartedYet", "You can finish the appointment once it starts.");
    public static readonly Error SlotTaken = Error.Conflict("Appointment.SlotTaken", "Someone just booked that time. Choose another one.");
    public static readonly Error PatientBusy = Error.Conflict("Appointment.PatientBusy", "The patient already has an appointment at that time.");
    public static readonly Error SlotUnavailable = Error.Validation("Appointment.SlotUnavailable", "That time is not available anymore.");
    public static readonly Error SpecialtyNotOffered = Error.Validation("Appointment.SpecialtyNotOffered", "The specialist does not offer that specialty.");
    public static readonly Error PersonUnavailable = Error.Validation("Appointment.PersonUnavailable", "The patient or the specialist is not available.");
    public static readonly Error PatientRequired = Error.Validation("Appointment.PatientRequired", "Choose the patient.");
    public static readonly Error CaptchaFailed = Error.Validation("Captcha.Invalid", "The security answer is wrong. Try a new one.");
    public static readonly Error InvalidRecordField = Error.Validation("Record.InvalidField", "A clinical field has an invalid value.");
    public static readonly Error ScheduleConflict = Error.Conflict("Schedule.Conflict", "Your schedule changed in another window. Reload and try again.");
    public static readonly Error OutsideOpeningHours = Error.Validation("Schedule.OutsideOpeningHours", "A time range is outside the clinic opening hours.");
    public static readonly Error Overlap = Error.Validation("Schedule.Overlap", "Two time ranges overlap on the same day.");
    public static readonly Error SpecialtyNotOfferedInSchedule = Error.Validation("Schedule.SpecialtyNotOffered", "A time range uses a specialty you do not offer.");
    public static readonly Error WindowTooShort = Error.Validation("Schedule.WindowTooShort", "A time range is shorter than one appointment.");
    public static readonly Error HistoryForbidden = Error.Forbidden("History.Forbidden", "You can only see the history of patients you treated.");
    public static readonly Error RecordFieldNotFound = Error.NotFound("RecordField.NotFound", "The clinical field does not exist.");
    public static readonly Error RecordFieldConflict = Error.Conflict("RecordField.Conflict", "Someone else changed this field. Reload and try again.");
    public static readonly Error UnknownReport = Error.NotFound("Report.NotFound", "Unknown report.");
}
