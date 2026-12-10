using System.Net;
using Clinica.Tests.Support;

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
}
