using System.Net;
using System.Text.Json.Nodes;
using Clinica.Tests.Support;

namespace Clinica.Tests;

[Collection(ClinicaCollection.Name)]
public sealed class ScheduleTests(ClinicaFixture fixture)
{
    private readonly ClinicHarness harness = new(fixture);

    [Fact]
    public async Task Specialist_schedule_offers_slots_only_on_the_weekdays_it_covers()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);
        await harness.SetWeekdaysScheduleAsync(specialist, specialtyId);
        var patient = await harness.NewActivePatientAsync();

        using var response = await patient.Client.GetAsync($"/api/v1/specialists/{specialist.Id}/slots?specialtyId={specialtyId}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.ReadJsonAsync();
        var days = body["days"]!.AsArray();
        Assert.NotEmpty(days);
        foreach (var day in days)
        {
            var date = DateOnly.Parse(day!["date"]!.GetValue<string>(), System.Globalization.CultureInfo.InvariantCulture);
            Assert.InRange(date.DayOfWeek, DayOfWeek.Monday, DayOfWeek.Friday);
        }

        var now = harness.Clock.GetUtcNow();
        var starts = days.SelectMany(d => d!["slots"]!.AsArray()).Select(s => DateTimeOffset.Parse(s!["startsAt"]!.GetValue<string>(), System.Globalization.CultureInfo.InvariantCulture));
        Assert.All(starts, startsAt => Assert.True(startsAt > now));
    }

    [Fact]
    public async Task Schedule_window_before_the_clinic_opens_returns_400_outside_opening_hours()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);

        using var response = await PutWindowsAsync(specialist, 0, new[] { Window(1, "07:00", "09:00", specialtyId) });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Schedule.OutsideOpeningHours", await response.ErrorCodeAsync());
    }

    [Fact]
    public async Task Overlapping_schedule_windows_on_the_same_day_return_400_overlap()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);

        using var response = await PutWindowsAsync(specialist, 0, new[]
        {
            Window(2, "08:00", "10:00", specialtyId),
            Window(2, "09:00", "11:00", specialtyId),
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Schedule.Overlap", await response.ErrorCodeAsync());
    }

    [Fact]
    public async Task Saving_the_schedule_with_a_stale_version_returns_409_schedule_conflict()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);

        using var response = await PutWindowsAsync(specialist, 99, new[] { Window(3, "08:00", "12:00", specialtyId) });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("Schedule.Conflict", await response.ErrorCodeAsync());
    }

    private static object Window(int day, string starts, string ends, Guid specialtyId) =>
        new { day, starts, ends, specialtyId };

    private static Task<HttpResponseMessage> PutWindowsAsync(Person specialist, int version, object[] windows) =>
        specialist.Client.PutJsonAsync("/api/v1/schedules/me", new { windows, timeOff = Array.Empty<object>(), version });
}
