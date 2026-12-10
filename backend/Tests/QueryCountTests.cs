using System.Net;
using Clinica.Tests.Support;

namespace Clinica.Tests;

[Collection(ClinicaCollection.Name)]
public sealed class QueryCountTests(ClinicaFixture fixture)
{
    private const int MaxQueriesPerList = 8;

    private readonly ClinicHarness harness = new(fixture);

    [Fact]
    public async Task Listing_appointments_runs_a_small_constant_number_of_sql_commands_whatever_the_page_size()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);
        await harness.SetWeekdaysScheduleAsync(specialist, specialtyId);
        var patient = await harness.NewActivePatientAsync();
        var slots = (await harness.AvailableSlotsAsync(patient.Client, specialist.Id, specialtyId)).Take(20).ToList();
        Assert.Equal(20, slots.Count);
        foreach (var slot in slots)
        {
            await harness.BookedAsync(patient, specialist.Id, specialtyId, slot);
        }

        using (await patient.Client.GetAsync("/api/v1/appointments?limit=20"))
        {
        }

        int twentyQueries;
        using (var scope = harness.Queries.Measure())
        {
            using var page = await patient.Client.GetAsync("/api/v1/appointments?limit=20");
            Assert.Equal(HttpStatusCode.OK, page.StatusCode);
            var body = await page.ReadJsonAsync();
            Assert.Equal(20, body["items"]!.AsArray().Count);
            Assert.Equal(20, body["total"]!.GetValue<int>());
            twentyQueries = scope.Count;
        }

        int fiveQueries;
        using (var scope = harness.Queries.Measure())
        {
            using var page = await patient.Client.GetAsync("/api/v1/appointments?limit=5");
            Assert.Equal(HttpStatusCode.OK, page.StatusCode);
            var body = await page.ReadJsonAsync();
            Assert.Equal(5, body["items"]!.AsArray().Count);
            Assert.Equal(20, body["total"]!.GetValue<int>());
            fiveQueries = scope.Count;
        }

        Assert.True(twentyQueries > 0, "The query counter saw no SQL commands.");
        Assert.True(twentyQueries <= MaxQueriesPerList, $"Listing 20 appointments ran {twentyQueries} SQL commands.");
        Assert.Equal(fiveQueries, twentyQueries);
    }
}
