namespace Clinica.Tests.Support;

public sealed class QueryScope(Func<int> read, Action release) : IDisposable
{
    public int Count => read();

    public void Dispose() => release();
}
