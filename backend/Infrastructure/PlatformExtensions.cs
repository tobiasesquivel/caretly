using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Clinica.Infrastructure.Events;
using Clinica.Infrastructure.Http;
using Clinica.Infrastructure.Persistence;
using Clinica.Infrastructure.Security;
using Clinica.Shared.Events;
using Clinica.Shared.Security;
using Microsoft.AspNetCore.DataProtection;
using Npgsql;

namespace Clinica.Infrastructure;

public static class PlatformExtensions
{
    public const string AuthRateLimit = "auth";

    public static IServiceCollection AddPlatform(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Clinica")
            ?? throw new InvalidOperationException("ConnectionStrings:Clinica is required.");

        services.AddSingleton(_ => new NpgsqlDataSourceBuilder(connectionString).Build());
        services.AddScoped<DbSession>();
        services.AddModuleDbContext<PlatformDbContext>("platform");
        services.AddHostedService<IdempotencyJanitor>();
        services.AddDataProtection().SetApplicationName("clinica").PersistKeysToDbContext<PlatformDbContext>();

        services.AddSingleton(TimeProvider.System);
        services.AddHttpContextAccessor();
        services.AddMemoryCache();
        services.AddScoped<ICurrentUser, CurrentUser>();
        services.AddSingleton<ICaptcha, Captcha>();
        services.AddScoped<IEventPublisher, InProcessEventPublisher>();
        services.AddScoped(typeof(ValidationFilter<>));
        services.AddScoped<TransactionFilter>();
        services.AddScoped<IdempotencyFilter>();

        services.AddProblemDetails(options =>
            options.CustomizeProblemDetails = context =>
            {
                context.ProblemDetails.Instance = null;
                context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier;
            });
        services.AddExceptionHandler<ProblemExceptionHandler>();

        services.ConfigureHttpJsonOptions(options =>
        {
            options.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
            options.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.Never;
            options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase));
            options.SerializerOptions.Converters.Add(new UtcInstantConverter());
            options.SerializerOptions.Converters.Add(new LocalTimeConverter());
        });

        services.AddAuthorizationBuilder()
            .AddPolicy(Policies.Patient, p => p.RequireRole(nameof(Role.Patient)))
            .AddPolicy(Policies.Specialist, p => p.RequireRole(nameof(Role.Specialist)))
            .AddPolicy(Policies.Admin, p => p.RequireRole(nameof(Role.Admin)))
            .AddPolicy(Policies.Staff, p => p.RequireRole(nameof(Role.Specialist), nameof(Role.Admin)))
            .AddPolicy(Policies.PatientOrAdmin, p => p.RequireRole(nameof(Role.Patient), nameof(Role.Admin)));

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = ErrorOrHttp.TooManyRequests;
            options.AddPolicy(AuthRateLimit, context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = configuration.GetValue("RateLimiting:AuthPerMinute", 20),
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                    }));
            options.OnRejected = async (context, cancellationToken) =>
            {
                context.HttpContext.Response.Headers.RetryAfter = "60";
                await context.HttpContext.Response.WriteAsJsonAsync(
                    new { status = 429, title = "Too many attempts. Wait a minute and try again.", code = "RateLimit.Exceeded" },
                    cancellationToken);
            };
        });

        return services;
    }
}
