namespace Clinica.Features.Scheduling.Domain;

internal sealed class RecordField : IVersioned
{
    private RecordField()
    {
    }

    public Guid Id { get; private set; }

    public string Label { get; private set; } = string.Empty;

    public RecordFieldKind Kind { get; private set; }

    public decimal? Min { get; private set; }

    public decimal? Max { get; private set; }

    public string? Unit { get; private set; }

    public bool IsActive { get; private set; }

    public int Order { get; private set; }

    public int Version { get; private set; }

    public static RecordField Create(string label, RecordFieldKind kind, decimal? min, decimal? max, string? unit, int order) => new()
    {
        Id = Guid.CreateVersion7(),
        Label = label.Trim(),
        Kind = kind,
        Min = kind == RecordFieldKind.Range ? min ?? 0 : min,
        Max = kind == RecordFieldKind.Range ? max ?? 100 : max,
        Unit = string.IsNullOrWhiteSpace(unit) ? null : unit.Trim(),
        IsActive = true,
        Order = order,
    };

    public void Update(string label, RecordFieldKind kind, decimal? min, decimal? max, string? unit, bool isActive, int order)
    {
        Label = label.Trim();
        Kind = kind;
        Min = kind == RecordFieldKind.Range ? min ?? 0 : min;
        Max = kind == RecordFieldKind.Range ? max ?? 100 : max;
        Unit = string.IsNullOrWhiteSpace(unit) ? null : unit.Trim();
        IsActive = isActive;
        Order = order;
    }
}
