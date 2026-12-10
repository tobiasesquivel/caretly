using System.Globalization;
using Clinica.Features.Scheduling.Domain;

namespace Clinica.Features.Scheduling.Appointments;

internal sealed record RecordResponse(IReadOnlyList<FieldValueResponse> Fields)
{
    public static RecordResponse? From(ClinicalRecord? record) => record is null
        ? null
        : new RecordResponse([.. record.Fields.Select(f => new FieldValueResponse(f.FieldId, f.Label, f.Kind, f.Unit, Typed(f)))]);

    private static object? Typed(RecordFieldValue field) => field.Kind switch
    {
        RecordFieldKind.Number or RecordFieldKind.Range => decimal.TryParse(field.Value, NumberStyles.Number, CultureInfo.InvariantCulture, out var number) ? number : null,
        RecordFieldKind.Boolean => field.Value == "true",
        _ => field.Value,
    };
}
