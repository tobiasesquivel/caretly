using Clinica.Features.Files.Persistence;
using Microsoft.Net.Http.Headers;

namespace Clinica.Features.Files.GetFile;

internal static class GetFileEndpoint
{
    public static void Map(RouteGroupBuilder group) =>
        group.MapGet("/{id:guid}", async (Guid id, FilesDbContext db, HttpContext http, CancellationToken cancellationToken) =>
        {
            var etag = $"\"{id:N}\"";
            if (http.Request.Headers.IfNoneMatch.ToString() == etag)
            {
                return Results.StatusCode(StatusCodes.Status304NotModified);
            }

            var file = await db.Files
                .AsNoTracking()
                .Where(f => f.Id == id)
                .Select(f => new { f.Content, f.ContentType })
                .FirstOrDefaultAsync(cancellationToken);
            if (file is null)
            {
                return Results.NotFound();
            }

            http.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
            http.Response.Headers[HeaderNames.ETag] = etag;
            return Results.File(file.Content, file.ContentType);
        })
        .AllowAnonymous();
}
