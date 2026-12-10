using Clinica.Infrastructure;
using Clinica.Infrastructure.Features;
using Clinica.Infrastructure.Security;
using Microsoft.AspNetCore.HttpOverrides;
using Scalar.AspNetCore;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((context, logger) => logger
    .ReadFrom.Configuration(context.Configuration)
    .Enrich.FromLogContext()
    .WriteTo.Console());

builder.Services.AddPlatform(builder.Configuration);
builder.Services.AddFeatures(builder.Configuration, typeof(Program).Assembly);
builder.Services.AddValidatorsFromAssembly(typeof(Program).Assembly, includeInternalTypes: true);
builder.Services.AddOpenApi();
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

var app = builder.Build();

app.UseForwardedHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseSecurityHeaders(policies => policies
    .AddDefaultApiSecurityHeaders()
    .AddReferrerPolicyStrictOriginWhenCrossOrigin());
app.UseSerilogRequestLogging();
app.UseMiddleware<CsrfMiddleware>();
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference("/api/docs");
}

app.MapFeatures();

if (!app.Configuration.GetValue("Database:SkipInitialization", false))
{
    await app.Services.InitializeDatabaseAsync(CancellationToken.None);
}

await app.RunAsync();

public partial class Program;
