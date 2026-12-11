using System.Net;
using Clinica.Features.Clinic;
using Clinica.Features.Clinic.Persistence;
using Clinica.Tests.Support;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Clinica.Tests;

[Collection(ClinicaCollection.Name)]
public sealed class ClinicSettingsTests(ClinicaFixture fixture)
{
    private readonly ClinicHarness harness = new(fixture);

    [Fact]
    public async Task Saving_the_settings_twice_keeps_one_row_per_weekday()
    {
        var admin = await harness.StartAsync();

        for (var round = 0; round < 2; round++)
        {
            var current = await (await admin.GetAsync("/api/v1/clinic")).ReadJsonAsync();
            Assert.Equal(7, current["openingHours"]!.AsArray().Count);
            current["tagline"] = $"Ronda {round}";

            using var saved = await admin.PutJsonAsync("/api/v1/clinic", current);
            Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
            var body = await saved.ReadJsonAsync();
            Assert.Equal(7, body["openingHours"]!.AsArray().Count);
            Assert.Equal(current["version"]!.GetValue<int>() + 1, body["version"]!.GetValue<int>());
        }
    }

    [Fact]
    public async Task A_stale_version_is_rejected_with_conflict()
    {
        var admin = await harness.StartAsync();
        var current = await (await admin.GetAsync("/api/v1/clinic")).ReadJsonAsync();
        current["tagline"] = "Primera edición";
        using var first = await admin.PutJsonAsync("/api/v1/clinic", current);
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);

        using var stale = await admin.PutJsonAsync("/api/v1/clinic", current);

        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        Assert.Equal("Clinic.Conflict", await stale.ErrorCodeAsync());
    }

    [Fact]
    public async Task The_demo_renames_a_clinic_still_saved_with_the_old_demo_name()
    {
        await harness.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        await using var scope = harness.Factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ClinicDbContext>();
        var settings = await db.Settings.SingleAsync(cancellationToken);
        var (name, tagline) = (settings.Name, settings.Tagline);
        settings.Name = "Clínica Online";
        settings.Tagline = "Tu salud, a un toque.";
        await db.SaveChangesAsync(cancellationToken);
        var demo = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Demo:Enabled"] = "true" })
            .Build();

        try
        {
            await new ClinicSeeder(db, demo).SeedAsync(cancellationToken);
            await new ClinicSeeder(db, demo).SeedAsync(cancellationToken);

            var current = await (await harness.NewClient().GetAsync("/api/v1/clinic")).ReadJsonAsync();
            Assert.Equal("Clínica del Parque", current["name"]!.GetValue<string>());
            Assert.Null(current["tagline"]);
        }
        finally
        {
            settings.Name = name;
            settings.Tagline = tagline;
            await db.SaveChangesAsync(cancellationToken);
            scope.ServiceProvider.GetRequiredService<ClinicModule>().Invalidate();
        }
    }

    [Fact]
    public async Task Without_the_demo_a_clinic_named_like_the_old_demo_keeps_its_name()
    {
        await harness.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        await using var scope = harness.Factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ClinicDbContext>();
        var settings = await db.Settings.SingleAsync(cancellationToken);
        var name = settings.Name;
        settings.Name = "Clínica Online";
        await db.SaveChangesAsync(cancellationToken);
        var production = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Demo:Enabled"] = "false" })
            .Build();

        try
        {
            await new ClinicSeeder(db, production).SeedAsync(cancellationToken);

            var current = await (await harness.NewClient().GetAsync("/api/v1/clinic")).ReadJsonAsync();
            Assert.Equal("Clínica Online", current["name"]!.GetValue<string>());
        }
        finally
        {
            settings.Name = name;
            await db.SaveChangesAsync(cancellationToken);
            scope.ServiceProvider.GetRequiredService<ClinicModule>().Invalidate();
        }
    }
}
