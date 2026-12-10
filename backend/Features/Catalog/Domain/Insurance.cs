namespace Clinica.Features.Catalog.Domain;

internal sealed class Insurance : IVersioned
{
    private Insurance()
    {
    }

    public Guid Id { get; private set; }

    public string Name { get; private set; } = string.Empty;

    public string NormalizedName { get; private set; } = string.Empty;

    public bool IsActive { get; private set; }

    public int Version { get; private set; }

    public static Insurance Create(string name) => new()
    {
        Id = Guid.CreateVersion7(),
        Name = name.Trim(),
        NormalizedName = SearchText.Normalize(name.Trim()),
        IsActive = true,
    };

    public void Update(string name, bool isActive)
    {
        Name = name.Trim();
        NormalizedName = SearchText.Normalize(Name);
        IsActive = isActive;
    }
}
