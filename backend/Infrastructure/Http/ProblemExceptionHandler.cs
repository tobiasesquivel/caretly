using Clinica.Infrastructure.Persistence;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Clinica.Infrastructure.Http;

internal sealed class ProblemExceptionHandler(IProblemDetailsService problems, ILogger<ProblemExceptionHandler> logger)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        var (status, code, title) = exception switch
        {
            DbUpdateConcurrencyException => (StatusCodes.Status409Conflict, "Concurrency.Conflict", "Someone else changed this data. Reload and try again."),
            DbUpdateException db when db.IsUniqueViolation() => (StatusCodes.Status409Conflict, "Conflict.Duplicate", "This data already exists."),
            BadHttpRequestException bad => (bad.StatusCode, "Request.Invalid", "The request is not valid."),
            OperationCanceledException when httpContext.RequestAborted.IsCancellationRequested => (499, "Request.Cancelled", "The request was cancelled."),
            _ => (StatusCodes.Status500InternalServerError, "Server.Error", "Something went wrong on our side."),
        };

        if (status >= 500)
        {
            logger.LogError(exception, "Unhandled exception on {Path}", httpContext.Request.Path);
        }

        httpContext.Response.StatusCode = status;
        return await problems.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = status,
                Title = title,
                Extensions = { ["code"] = code },
            },
        });
    }
}
