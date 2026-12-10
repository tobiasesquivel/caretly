namespace Clinica.Infrastructure.Http;

public static class ErrorOrHttp
{
    public const int TooManyRequests = 429;

    public static IResult ToProblem(this List<Error> errors)
    {
        var first = errors[0];
        if (errors.TrueForAll(e => e.Type == ErrorType.Validation) && errors.Any(e => e.Metadata?.ContainsKey("field") == true))
        {
            var fields = errors
                .GroupBy(e => e.Metadata?["field"]?.ToString() ?? string.Empty)
                .ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray());
            return TypedResults.ValidationProblem(
                fields,
                title: "Validation failed",
                extensions: new Dictionary<string, object?> { ["code"] = "Validation.Failed" });
        }

        var status = first.Type switch
        {
            ErrorType.Validation => StatusCodes.Status400BadRequest,
            ErrorType.NotFound => StatusCodes.Status404NotFound,
            ErrorType.Conflict => StatusCodes.Status409Conflict,
            ErrorType.Unauthorized => StatusCodes.Status401Unauthorized,
            ErrorType.Forbidden => StatusCodes.Status403Forbidden,
            ErrorType.Failure => StatusCodes.Status400BadRequest,
            _ when first.NumericType == TooManyRequests => TooManyRequests,
            _ => StatusCodes.Status500InternalServerError,
        };

        return TypedResults.Problem(
            statusCode: status,
            title: first.Description,
            extensions: new Dictionary<string, object?> { ["code"] = first.Code });
    }

    public static IResult ToProblemList(this Error error) => ToProblem([error]);

    public static IResult ToOk<T>(this ErrorOr<T> result) =>
        result.Match(value => (IResult)TypedResults.Ok(value), ToProblem);

    public static IResult ToNoContent<T>(this ErrorOr<T> result) =>
        result.Match(_ => (IResult)TypedResults.NoContent(), ToProblem);

    public static IResult ToCreated<T>(this ErrorOr<T> result, Func<T, string> location) =>
        result.Match(value => (IResult)TypedResults.Created(location(value), value), ToProblem);

    public static IResult ToResult<T>(this ErrorOr<T> result, Func<T, IResult> onValue) =>
        result.Match(onValue, ToProblem);

    public static Error TooMany(string code, string description) =>
        Error.Custom(TooManyRequests, code, description);
}
