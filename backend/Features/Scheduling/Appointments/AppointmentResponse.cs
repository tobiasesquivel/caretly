using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Appointments;

internal sealed record AppointmentResponse(
    Guid Id,
    AppointmentStatus Status,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt,
    SpecialtyRef Specialty,
    PersonRef Specialist,
    PersonRef Patient,
    Cancellation? Cancellation,
    Rejection? Rejection,
    string? Review,
    RecordResponse? Record,
    Rating? Rating,
    SurveyAnswers? Survey,
    DateTimeOffset? ConfirmedAt,
    DateTimeOffset? ArrivedAt,
    DateTimeOffset CreatedAt,
    int Version,
    IReadOnlyList<AppointmentAction> AllowedActions);
