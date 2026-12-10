using System.Net;
using System.Text.Json.Nodes;
using Clinica.Features.Scheduling.Reminders;
using Clinica.Tests.Support;
using Microsoft.Extensions.DependencyInjection;

namespace Clinica.Tests;

[Collection(ClinicaCollection.Name)]
public sealed class AttendanceTests(ClinicaFixture fixture)
{
    private readonly ClinicHarness harness = new(fixture);

    [Fact]
    public async Task Patient_confirms_attendance_once_and_the_specialist_sees_it()
    {
        var (specialist, patient, _, _, booked) = await SetupAsync();
        var id = booked["id"]!.GetValue<string>();
        Assert.Contains("confirm", Actions(booked));
        Assert.DoesNotContain("confirm", Actions(await GetAsync(specialist.Client, id)));

        var confirmed = await PostAsync(patient.Client, id, "confirm", new { version = Version(booked) });

        Assert.NotNull(confirmed["confirmedAt"]);
        Assert.DoesNotContain("confirm", Actions(confirmed));
        Assert.NotNull((await GetAsync(specialist.Client, id))["confirmedAt"]);
    }

    [Fact]
    public async Task Reception_checks_in_a_patient_only_near_the_appointment_time()
    {
        var (_, _, _, startsAt, booked) = await SetupAsync();
        var admin = await harness.LoginAsync(ClinicHarness.AdminEmail, ClinicHarness.AdminPassword);
        var id = booked["id"]!.GetValue<string>();
        Assert.DoesNotContain("checkIn", Actions(await GetAsync(admin, id)));

        using var tooEarly = await admin.PostJsonAsync($"/api/v1/appointments/{id}/check-in", new { version = Version(booked) });
        Assert.Equal(HttpStatusCode.Conflict, tooEarly.StatusCode);
        Assert.Equal("Appointment.ActionNotAllowed", await tooEarly.ErrorCodeAsync());

        harness.Clock.Set(startsAt.AddMinutes(-20));
        var arrived = await PostAsync(admin, id, "check-in", new { version = Version(booked) });

        Assert.NotNull(arrived["arrivedAt"]);
        Assert.DoesNotContain("checkIn", Actions(arrived));
        harness.Clock.Set(startsAt.AddMinutes(10));
        Assert.DoesNotContain("noShow", Actions(await GetAsync(admin, id)));
    }

    [Fact]
    public async Task Specialist_marks_a_no_show_after_the_start_and_it_counts_in_the_summary()
    {
        var (specialist, patient, _, startsAt, booked) = await SetupAsync();
        var id = booked["id"]!.GetValue<string>();
        var accepted = await PostAsync(specialist.Client, id, "accept", new { version = Version(booked) });

        using var early = await specialist.Client.PostJsonAsync($"/api/v1/appointments/{id}/no-show", new { version = Version(accepted) });
        Assert.Equal(HttpStatusCode.Conflict, early.StatusCode);

        harness.Clock.Set(startsAt.AddMinutes(15));
        var noShow = await PostAsync(specialist.Client, id, "no-show", new { version = Version(accepted) });

        Assert.Equal("noShow", noShow["status"]!.GetValue<string>());
        Assert.Empty(Actions(noShow));
        using var summary = await patient.Client.GetAsync("/api/v1/appointments/summary");
        var counts = (await summary.ReadJsonAsync())["counts"]!;
        Assert.Equal(1, counts["noShow"]!.GetValue<int>());
    }

    [Fact]
    public async Task Reminder_goes_out_once_inside_the_clinic_window_and_skips_late_bookings()
    {
        var (_, patient, _, startsAt, booked) = await SetupAsync(clinic => clinic["reminderHours"] = 24);
        var id = booked["id"]!.GetValue<string>();

        harness.Clock.Set(startsAt.AddHours(-30));
        await SendRemindersAsync();
        Assert.DoesNotContain(await harness.SubjectsToAsync(patient.Email), s => s.StartsWith("Recordatorio", StringComparison.Ordinal));

        harness.Clock.Set(startsAt.AddHours(-23));
        await SendRemindersAsync();
        await SendRemindersAsync();
        var reminders = (await EmailOutbox.MessagesToAsync(harness.ConnectionString, patient.Email, TestContext.Current.CancellationToken))
            .Where(m => m.Subject.StartsWith("Recordatorio", StringComparison.Ordinal))
            .ToList();
        var reminder = Assert.Single(reminders);
        Assert.Contains($"/app/turnos?turno={id}", reminder.Text);

        var late = await harness.NewActivePatientAsync();
        var (_, lateSpecialistId, lateSpecialtyId) = await NewSpecialistWithSlotsAsync();
        var lateStart = await harness.FirstAvailableSlotAsync(late.Client, lateSpecialistId, lateSpecialtyId);
        harness.Clock.Set(lateStart.AddHours(-5));
        await harness.BookedAsync(late, lateSpecialistId, lateSpecialtyId, lateStart);
        await SendRemindersAsync();
        Assert.DoesNotContain(await harness.SubjectsToAsync(late.Email), s => s.StartsWith("Recordatorio", StringComparison.Ordinal));
    }

    [Fact]
    public async Task Reminders_stay_off_when_the_clinic_sets_zero_hours()
    {
        var (_, patient, _, startsAt, _) = await SetupAsync(clinic => clinic["reminderHours"] = 0);

        harness.Clock.Set(startsAt.AddHours(-2));
        await SendRemindersAsync();

        Assert.DoesNotContain(await harness.SubjectsToAsync(patient.Email), s => s.StartsWith("Recordatorio", StringComparison.Ordinal));
    }

    private async Task SendRemindersAsync()
    {
        await using var scope = harness.Factory.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<AppointmentReminders>().SendDueAsync(TestContext.Current.CancellationToken);
    }

    private async Task<(Person Specialist, Guid SpecialistId, Guid SpecialtyId)> NewSpecialistWithSlotsAsync()
    {
        var admin = await harness.LoginAsync(ClinicHarness.AdminEmail, ClinicHarness.AdminPassword);
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);
        await harness.SetWeekdaysScheduleAsync(specialist, specialtyId);
        return (specialist, specialist.Id, specialtyId);
    }

    private async Task<(Person Specialist, Person Patient, Guid SpecialtyId, DateTimeOffset StartsAt, JsonNode Booked)> SetupAsync(Action<JsonObject>? adjustClinic = null)
    {
        var admin = await harness.StartAsync(adjustClinic);
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);
        await harness.SetWeekdaysScheduleAsync(specialist, specialtyId);
        var patient = await harness.NewActivePatientAsync();
        var startsAt = await harness.FirstAvailableSlotAsync(patient.Client, specialist.Id, specialtyId);
        var booked = await harness.BookedAsync(patient, specialist.Id, specialtyId, startsAt);
        return (specialist, patient, specialtyId, startsAt, booked);
    }

    private static async Task<JsonNode> PostAsync(ApiClient client, string id, string action, object body)
    {
        using var response = await client.PostJsonAsync($"/api/v1/appointments/{id}/{action}", body);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.ReadJsonAsync();
    }

    private static async Task<JsonNode> GetAsync(ApiClient client, string id)
    {
        using var response = await client.GetAsync($"/api/v1/appointments/{id}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.ReadJsonAsync();
    }

    private static int Version(JsonNode appointment) => appointment["version"]!.GetValue<int>();

    private static HashSet<string> Actions(JsonNode appointment) =>
        appointment["allowedActions"]!.AsArray().Select(a => a!.GetValue<string>()).ToHashSet();
}
