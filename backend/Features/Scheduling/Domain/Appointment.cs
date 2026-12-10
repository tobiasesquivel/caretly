namespace Clinica.Features.Scheduling.Domain;

internal sealed class Appointment : IVersioned
{
    private Appointment()
    {
    }

    public Guid Id { get; private set; }

    public Guid PatientId { get; private set; }

    public Guid SpecialistId { get; private set; }

    public Guid SpecialtyId { get; private set; }

    public DateTimeOffset StartsAt { get; private set; }

    public DateTimeOffset EndsAt { get; private set; }

    public AppointmentStatus Status { get; private set; }

    public string PatientName { get; private set; } = string.Empty;

    public string SpecialistName { get; private set; } = string.Empty;

    public string SpecialtyName { get; private set; } = string.Empty;

    public string SpecialtyIcon { get; private set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; private set; }

    public Guid CreatedBy { get; private set; }

    public DateTimeOffset? AcceptedAt { get; private set; }

    public DateTimeOffset? CompletedAt { get; private set; }

    public DateTimeOffset? ConfirmedAt { get; private set; }

    public DateTimeOffset? ArrivedAt { get; private set; }

    public DateTimeOffset? NoShowAt { get; private set; }

    public DateTimeOffset? ReminderSentAt { get; private set; }

    public Cancellation? Cancellation { get; private set; }

    public Rejection? Rejection { get; private set; }

    public string? Review { get; private set; }

    public ClinicalRecord? Record { get; private set; }

    public Rating? Rating { get; private set; }

    public SurveyAnswers? Survey { get; private set; }

    public string SearchText { get; private set; } = string.Empty;

    public int Version { get; private set; }

    public static Appointment Book(
        Guid patientId,
        string patientName,
        Guid specialistId,
        string specialistName,
        Guid specialtyId,
        string specialtyName,
        string specialtyIcon,
        DateTimeOffset startsAt,
        int minutes,
        Guid createdBy,
        DateTimeOffset now)
    {
        var appointment = new Appointment
        {
            Id = Guid.CreateVersion7(),
            PatientId = patientId,
            PatientName = patientName,
            SpecialistId = specialistId,
            SpecialistName = specialistName,
            SpecialtyId = specialtyId,
            SpecialtyName = specialtyName,
            SpecialtyIcon = specialtyIcon,
            StartsAt = startsAt,
            EndsAt = startsAt.AddMinutes(minutes),
            Status = AppointmentStatus.Pending,
            CreatedAt = now,
            CreatedBy = createdBy,
        };
        appointment.RefreshSearchText();
        return appointment;
    }

    public void Accept(DateTimeOffset now)
    {
        Status = AppointmentStatus.Accepted;
        AcceptedAt = now;
        RefreshSearchText();
    }

    public void Reject(string reason, DateTimeOffset now)
    {
        Status = AppointmentStatus.Rejected;
        Rejection = new Rejection(reason.Trim(), now);
        RefreshSearchText();
    }

    public void Cancel(string reason, Role by, DateTimeOffset now)
    {
        Status = AppointmentStatus.Cancelled;
        Cancellation = new Cancellation(reason.Trim(), by, now);
        RefreshSearchText();
    }

    public void Complete(string review, ClinicalRecord record, DateTimeOffset now)
    {
        Status = AppointmentStatus.Completed;
        Review = review.Trim();
        Record = record;
        CompletedAt = now;
        RefreshSearchText();
    }

    public void Confirm(DateTimeOffset now) => ConfirmedAt = now;

    public void CheckIn(DateTimeOffset now) => ArrivedAt = now;

    public void MarkNoShow(DateTimeOffset now)
    {
        Status = AppointmentStatus.NoShow;
        NoShowAt = now;
        RefreshSearchText();
    }

    public void MarkReminded(DateTimeOffset now) => ReminderSentAt = now;

    public void Rate(int stars, string? comment, DateTimeOffset now) =>
        Rating = new Rating(stars, string.IsNullOrWhiteSpace(comment) ? null : comment.Trim(), now);

    public void AnswerSurvey(SurveyAnswers survey) => Survey = survey;

    public void RenamePerson(Guid personId, string fullName)
    {
        if (PatientId == personId)
        {
            PatientName = fullName;
        }

        if (SpecialistId == personId)
        {
            SpecialistName = fullName;
        }

        RefreshSearchText();
    }

    private void RefreshSearchText() =>
        SearchText = Clinica.Shared.Text.SearchText.Normalize(
            PatientName,
            SpecialistName,
            SpecialtyName,
            StatusWords(Status),
            Review,
            Cancellation?.Reason,
            Rejection?.Reason,
            Record?.SearchableText());

    private static string StatusWords(AppointmentStatus status) => status switch
    {
        AppointmentStatus.Pending => "pendiente pending pendente",
        AppointmentStatus.Accepted => "aceptado accepted aceito confirmado",
        AppointmentStatus.Completed => "realizado completed realizado finalizado",
        AppointmentStatus.Cancelled => "cancelado cancelled cancelado",
        AppointmentStatus.Rejected => "rechazado rejected recusado",
        AppointmentStatus.NoShow => "ausente no show faltou",
        _ => string.Empty,
    };
}
