using System.Text;
using System.Text.Json;
using Clinica.Infrastructure.Persistence;
using Clinica.Shared.Security;
using Microsoft.Extensions.Options;
using JsonOptions = Microsoft.AspNetCore.Http.Json.JsonOptions;

namespace Clinica.Infrastructure.Http;

internal sealed class IdempotencyFilter(
    PlatformDbContext db,
    ICurrentUser currentUser,
    TimeProvider time,
    IOptions<JsonOptions> jsonOptions) : IEndpointFilter
{
    public const string Header = "Idempotency-Key";
    public const string ReplayedHeader = "Idempotent-Replayed";

    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var http = context.HttpContext;
        var key = http.Request.Headers[Header].ToString();
        if (string.IsNullOrWhiteSpace(key))
        {
            return await next(context);
        }

        if (key.Length > 128)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Idempotency key too long",
                extensions: new Dictionary<string, object?> { ["code"] = "Idempotency.InvalidKey" });
        }

        var scope = currentUser.IsAuthenticated ? currentUser.Id.ToString("N") : $"anon:{http.Connection.RemoteIpAddress}";
        var endpoint = $"{http.Request.Method} {http.Request.Path}";
        var cancellationToken = http.RequestAborted;

        var existing = await db.IdempotencyRecords
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Scope == scope && r.Key == key, cancellationToken);
        if (existing is not null)
        {
            if (existing.Endpoint != endpoint)
            {
                return TypedResults.Problem(
                    statusCode: StatusCodes.Status422UnprocessableEntity,
                    title: "Idempotency key reused for another request",
                    extensions: new Dictionary<string, object?> { ["code"] = "Idempotency.KeyReused" });
            }

            http.Response.Headers[ReplayedHeader] = "true";
            if (existing.Location is not null)
            {
                http.Response.Headers.Location = existing.Location;
            }

            return Results.Content(existing.Body, "application/json", Encoding.UTF8, existing.StatusCode);
        }

        var result = await next(context);
        if (result is IStatusCodeHttpResult { StatusCode: >= 200 and < 300 } status && result is IValueHttpResult valued)
        {
            db.IdempotencyRecords.Add(new IdempotencyRecord
            {
                Scope = scope,
                Key = key,
                Endpoint = endpoint,
                StatusCode = status.StatusCode ?? StatusCodes.Status200OK,
                Body = JsonSerializer.Serialize(valued.Value, jsonOptions.Value.SerializerOptions),
                Location = result.GetType().GetProperty("Location")?.GetValue(result) as string,
                CreatedAt = time.GetUtcNow(),
            });

            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException ex) when (ex.IsUniqueViolation())
            {
                return TypedResults.Problem(
                    statusCode: StatusCodes.Status409Conflict,
                    title: "The same request is already being processed",
                    extensions: new Dictionary<string, object?> { ["code"] = "Idempotency.InFlight" });
            }
        }

        return result;
    }
}
