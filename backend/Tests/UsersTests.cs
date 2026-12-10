using System.Net;
using Clinica.Tests.Support;

namespace Clinica.Tests;

[Collection(ClinicaCollection.Name)]
public sealed class UsersTests(ClinicaFixture fixture)
{
    private readonly ClinicHarness harness = new(fixture);

    [Fact]
    public async Task Admin_pages_through_the_users_list_with_the_cursor_and_sees_the_total_on_every_page()
    {
        var admin = await harness.StartAsync();
        var marker = "pagina" + Guid.NewGuid().ToString("N")[..10];
        var registered = new List<string>();
        for (var i = 0; i < 5; i++)
        {
            var patient = await harness.NewActivePatientAsync(marker);
            registered.Add(patient.Id.ToString());
        }

        var seen = new List<string>();
        string? cursor = null;
        var pageSizes = new List<int>();
        var totals = new List<int>();
        do
        {
            var path = $"/api/v1/users?role=patient&q={marker}&limit=2" + (cursor is null ? string.Empty : $"&cursor={Uri.EscapeDataString(cursor)}");
            using var response = await admin.GetAsync(path);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var body = await response.ReadJsonAsync();
            var items = body["items"]!.AsArray();
            pageSizes.Add(items.Count);
            totals.Add(body["total"]!.GetValue<int>());
            seen.AddRange(items.Select(item => item!["id"]!.GetValue<string>()));
            cursor = body["nextCursor"]?.GetValue<string>();
        }
        while (cursor is not null);

        Assert.Equal([2, 2, 1], pageSizes);
        Assert.Equal([5, 5, 5], totals);
        Assert.Equal(registered.OrderBy(x => x), seen.OrderBy(x => x));
    }

    [Fact]
    public async Task Admin_exports_the_users_list_as_an_excel_file()
    {
        var admin = await harness.StartAsync();

        using var response = await admin.GetAsync("/api/v1/users?format=xlsx");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", response.Content.Headers.ContentType?.MediaType);
        var bytes = await response.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken);
        Assert.Equal((byte)'P', bytes[0]);
        Assert.Equal((byte)'K', bytes[1]);
    }

    [Fact]
    public async Task Disabling_a_specialist_cancels_their_future_appointments_and_blocks_sign_in()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);
        await harness.SetWeekdaysScheduleAsync(specialist, specialtyId);
        var patient = await harness.NewActivePatientAsync();
        var startsAt = await harness.FirstAvailableSlotAsync(patient.Client, specialist.Id, specialtyId);
        var booked = await harness.BookedAsync(patient, specialist.Id, specialtyId, startsAt);
        var appointmentId = booked["id"]!.GetValue<string>();

        using var disabled = await harness.SetStatusAsync(admin, specialist.Id, "disabled");
        Assert.Equal(HttpStatusCode.OK, disabled.StatusCode);

        using var appointment = await patient.Client.GetAsync($"/api/v1/appointments/{appointmentId}");
        var body = await appointment.ReadJsonAsync();
        Assert.Equal("cancelled", body["status"]!.GetValue<string>());
        Assert.Equal("admin", body["cancellation"]!["by"]!.GetValue<string>());
        Assert.False(string.IsNullOrWhiteSpace(body["cancellation"]!["reason"]!.GetValue<string>()));

        using var blocked = await harness.NewClient().PostJsonAsync("/api/v1/auth/login", new { email = specialist.Email, password = ClinicHarness.Password });
        Assert.Equal(HttpStatusCode.Forbidden, blocked.StatusCode);
        Assert.Equal("Auth.Disabled", await blocked.ErrorCodeAsync());

        using var oldSession = await specialist.Client.GetAsync("/api/v1/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, oldSession.StatusCode);
    }
}
