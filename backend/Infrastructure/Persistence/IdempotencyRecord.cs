namespace Clinica.Infrastructure.Persistence;

public sealed class IdempotencyRecord
{
    public required string Scope { get; init; }

    public required string Key { get; init; }

    public required string Endpoint { get; init; }

    public required int StatusCode { get; init; }

    public required string Body { get; init; }

    public required string? Location { get; init; }

    public required DateTimeOffset CreatedAt { get; init; }
}
