using System.Globalization;
using System.Text.Json;
using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Notifications.Contracts;
using Clinica.Features.Scheduling.Appointments;
using Clinica.Features.Scheduling.Domain;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.Actions;

internal sealed class AppointmentActionsHandler(
    SchedulingDbContext db,
    AppointmentReader reader,
    AppointmentNotices notices,
    IClinicModule clinic,
    TimeProvider time)
{
    public Task<ErrorOr<AppointmentResponse>> AcceptAsync(Guid id, VersionRequest request, CancellationToken cancellationToken) =>
        RunAsync(id, request.Version, AppointmentAction.Accept, a =>
        {
            a.Accept(time.GetUtcNow());
            return Task.FromResult<ErrorOr<Notice[]>>(new[] { new Notice(a.PatientId, EmailTemplate.AppointmentAccepted, null) });
        }, cancellationToken);

    public Task<ErrorOr<AppointmentResponse>> RejectAsync(Guid id, ReasonRequest request, CancellationToken cancellationToken) =>
        RunAsync(id, request.Version, AppointmentAction.Reject, a =>
        {
            a.Reject(request.Reason, time.GetUtcNow());
            return Task.FromResult<ErrorOr<Notice[]>>(new[] { new Notice(a.PatientId, EmailTemplate.AppointmentRejected, request.Reason) });
        }, cancellationToken);

    public Task<ErrorOr<AppointmentResponse>> CancelAsync(Guid id, ReasonRequest request, CancellationToken cancellationToken) =>
        RunAsync(id, request.Version, AppointmentAction.Cancel, a =>
        {
            var by = reader.Viewer.Role;
            a.Cancel(request.Reason, by, time.GetUtcNow());
            Notice[] notify = by switch
            {
                Role.Patient => [new Notice(a.SpecialistId, EmailTemplate.AppointmentCancelled, request.Reason)],
                Role.Specialist => [new Notice(a.PatientId, EmailTemplate.AppointmentCancelled, request.Reason)],
                _ => [new Notice(a.PatientId, EmailTemplate.AppointmentCancelled, request.Reason), new Notice(a.SpecialistId, EmailTemplate.AppointmentCancelled, request.Reason)],
            };
            return Task.FromResult<ErrorOr<Notice[]>>(notify);
        }, cancellationToken);

    public Task<ErrorOr<AppointmentResponse>> CompleteAsync(Guid id, CompleteRequest request, CancellationToken cancellationToken) =>
        RunAsync(id, request.Version, AppointmentAction.Complete, async a =>
        {
            var record = await BuildRecordAsync(request.Record, cancellationToken);
            if (record.IsError)
            {
                return record.Errors;
            }

            a.Complete(request.Review, record.Value, time.GetUtcNow());
            return Array.Empty<Notice>();
        }, cancellationToken);

    public Task<ErrorOr<AppointmentResponse>> ConfirmAsync(Guid id, VersionRequest request, CancellationToken cancellationToken) =>
        RunAsync(id, request.Version, AppointmentAction.Confirm, a =>
        {
            a.Confirm(time.GetUtcNow());
            return Task.FromResult<ErrorOr<Notice[]>>(Array.Empty<Notice>());
        }, cancellationToken);

    public Task<ErrorOr<AppointmentResponse>> CheckInAsync(Guid id, VersionRequest request, CancellationToken cancellationToken) =>
        RunAsync(id, request.Version, AppointmentAction.CheckIn, a =>
        {
            a.CheckIn(time.GetUtcNow());
            return Task.FromResult<ErrorOr<Notice[]>>(Array.Empty<Notice>());
        }, cancellationToken);

    public Task<ErrorOr<AppointmentResponse>> NoShowAsync(Guid id, VersionRequest request, CancellationToken cancellationToken) =>
        RunAsync(id, request.Version, AppointmentAction.NoShow, a =>
        {
            a.MarkNoShow(time.GetUtcNow());
            return Task.FromResult<ErrorOr<Notice[]>>(Array.Empty<Notice>());
        }, cancellationToken);

    public Task<ErrorOr<AppointmentResponse>> RateAsync(Guid id, RatingRequest request, CancellationToken cancellationToken) =>
        RunAsync(id, request.Version, AppointmentAction.Rate, a =>
        {
            a.Rate(request.Stars, request.Comment, time.GetUtcNow());
            return Task.FromResult<ErrorOr<Notice[]>>(Array.Empty<Notice>());
        }, cancellationToken);

    public Task<ErrorOr<AppointmentResponse>> SurveyAsync(Guid id, SurveyRequest request, CancellationToken cancellationToken) =>
        RunAsync(id, request.Version, AppointmentAction.Survey, a =>
        {
            var s = request.Survey;
            a.AnswerSurvey(new SurveyAnswers(s.Overall, s.Punctuality, [.. s.Highlights], s.RecommendScore, string.IsNullOrWhiteSpace(s.Comment) ? null : s.Comment.Trim(), time.GetUtcNow()));
            return Task.FromResult<ErrorOr<Notice[]>>(Array.Empty<Notice>());
        }, cancellationToken);

    private async Task<ErrorOr<AppointmentResponse>> RunAsync(
        Guid id,
        int version,
        AppointmentAction action,
        Func<Appointment, Task<ErrorOr<Notice[]>>> apply,
        CancellationToken cancellationToken)
    {
        var viewer = reader.Viewer;
        var appointment = await db.Appointments.VisibleTo(viewer).FirstOrDefaultAsync(a => a.Id == id, cancellationToken);
        if (appointment is null)
        {
            return SchedulingErrors.NotFound;
        }

        if (appointment.Version != version)
        {
            return SchedulingErrors.Conflict;
        }

        var rules = await clinic.GetRulesAsync(cancellationToken);
        var allowed = AppointmentRules.Check(action, appointment, viewer, time.GetUtcNow(), rules.CancellationNoticeHours);
        if (allowed.IsError)
        {
            return allowed.Errors;
        }

        var notify = await apply(appointment);
        if (notify.IsError)
        {
            return notify.Errors;
        }

        await db.SaveChangesAsync(cancellationToken);
        await notices.SendAsync([.. notify.Value.Select(n => (appointment, n.To, n.Template, n.Reason))], cancellationToken);
        return await reader.ReadAsync(appointment, cancellationToken);
    }

    private async Task<ErrorOr<ClinicalRecord>> BuildRecordAsync(RecordInput input, CancellationToken cancellationToken)
    {
        var fieldIds = (input.Fields ?? []).Select(f => f.FieldId).ToList();
        var fields = await db.RecordFields.AsNoTracking().Where(f => fieldIds.Contains(f.Id) && f.IsActive).ToDictionaryAsync(f => f.Id, cancellationToken);
        var values = new List<RecordFieldValue>();
        foreach (var item in input.Fields ?? [])
        {
            if (!fields.TryGetValue(item.FieldId, out var field) || !TryRead(field, item.Value, out var value))
            {
                return SchedulingErrors.InvalidRecordField;
            }

            if (value is not null)
            {
                values.Add(new RecordFieldValue(field.Id, field.Label, field.Kind, field.Unit, value));
            }
        }

        return new ClinicalRecord(
            input.HeightCm,
            input.WeightKg,
            input.TemperatureC,
            input.BloodPressure.Trim(),
            [.. (input.Extras ?? []).Select(e => new RecordExtra(e.Key.Trim(), e.Value.Trim()))],
            [.. values.OrderBy(v => fields[v.FieldId].Order)]);
    }

    private static bool TryRead(RecordField field, JsonElement element, out string? value)
    {
        value = null;
        if (element.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined)
        {
            return true;
        }

        switch (field.Kind)
        {
            case RecordFieldKind.Boolean when element.ValueKind is JsonValueKind.True or JsonValueKind.False:
                value = element.GetBoolean() ? "true" : "false";
                return true;
            case RecordFieldKind.Number or RecordFieldKind.Range when element.ValueKind == JsonValueKind.Number:
                var number = element.GetDecimal();
                if ((field.Min is { } min && number < min) || (field.Max is { } max && number > max))
                {
                    return false;
                }

                value = number.ToString(CultureInfo.InvariantCulture);
                return true;
            case RecordFieldKind.Text when element.ValueKind == JsonValueKind.String:
                var text = element.GetString()?.Trim();
                if (text is { Length: > 200 })
                {
                    return false;
                }

                value = string.IsNullOrEmpty(text) ? null : text;
                return true;
            default:
                return false;
        }
    }

    private sealed record Notice(Guid To, EmailTemplate Template, string? Reason);
}
