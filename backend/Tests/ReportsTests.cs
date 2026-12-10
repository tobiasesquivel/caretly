using System.Net;
using Clinica.Tests.Support;

namespace Clinica.Tests;

[Collection(ClinicaCollection.Name)]
public sealed class ReportsTests(ClinicaFixture fixture)
{
    private static readonly string[] AdminReports =
    [
        "/api/v1/reports/appointments-by-status",
        "/api/v1/reports/appointments-by-day",
        "/api/v1/reports/specialists-by-specialty",
        "/api/v1/reports/logins",
    ];

    private readonly ClinicHarness harness = new(fixture);

    [Fact]
    public async Task Admin_reads_every_report_with_200()
    {
        var admin = await harness.StartAsync();

        foreach (var path in AdminReports)
        {
            using var response = await admin.GetAsync(path);
            Assert.True(response.StatusCode == HttpStatusCode.OK, $"{path} returned {(int)response.StatusCode}");
        }
    }

    [Fact]
    public async Task Patient_gets_403_on_every_report_and_on_the_users_list()
    {
        await harness.StartAsync();
        var patient = await harness.NewActivePatientAsync();

        foreach (var path in AdminReports.Append("/api/v1/users"))
        {
            using var response = await patient.Client.GetAsync(path);
            Assert.True(response.StatusCode == HttpStatusCode.Forbidden, $"{path} returned {(int)response.StatusCode}");
        }
    }
}
