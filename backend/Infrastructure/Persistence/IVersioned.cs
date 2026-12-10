namespace Clinica.Infrastructure.Persistence;

public interface IVersioned
{
    int Version { get; }
}
