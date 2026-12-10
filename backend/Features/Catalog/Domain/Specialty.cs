namespace Clinica.Features.Catalog.Domain;

internal sealed class Specialty : IVersioned
{
    public static readonly string[] Icons = ["heart", "baby", "eye", "ear", "bone", "brain", "tooth", "skin", "stethoscope", "lungs", "pill", "activity"];

    private Specialty()
    {
    }

    public Guid Id { get; private set; }

    public string Name { get; private set; } = string.Empty;

    public string NormalizedName { get; private set; } = string.Empty;

    public string? Description { get; private set; }

    public string Icon { get; private set; } = "stethoscope";

    public int DefaultMinutes { get; private set; }

    public bool IsActive { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public int Version { get; private set; }

    public static Specialty Create(string name, string? description, string icon, int defaultMinutes, DateTimeOffset now) => new()
    {
        Id = Guid.CreateVersion7(),
        Name = name.Trim(),
        NormalizedName = SearchText.Normalize(name.Trim()),
        Description = description?.Trim(),
        Icon = Icons.Contains(icon) ? icon : "stethoscope",
        DefaultMinutes = defaultMinutes,
        IsActive = true,
        CreatedAt = now,
    };

    public void Update(string name, string? description, string icon, int defaultMinutes, bool isActive)
    {
        Name = name.Trim();
        NormalizedName = SearchText.Normalize(Name);
        Description = description?.Trim();
        Icon = Icons.Contains(icon) ? icon : "stethoscope";
        DefaultMinutes = defaultMinutes;
        IsActive = isActive;
    }
}
