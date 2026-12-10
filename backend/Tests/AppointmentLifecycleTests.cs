using System.Net;
using System.Text.Json.Nodes;
using Clinica.Tests.Support;

namespace Clinica.Tests;

[Collection(ClinicaCollection.Name)]
public sealed class AppointmentLifecycleTests(ClinicaFixture fixture)
{
    private readonly ClinicHarness harness = new(fixture);

    [Fact]
    public async Task Appointment_runs_from_pending_to_completed_then_rated()
    {
        var setup = await SetupAsync();
        var (specialist, patient, specialtyId, startsAt, booked) = setup;
        var id = booked["id"]!.GetValue<string>();
        Assert.Contains("cancel", Actions(booked));
        Assert.DoesNotContain("accept", Actions(booked));

        var pendingForSpecialist = await GetAsync(specialist.Client, id);
        Assert.Contains("accept", Actions(pendingForSpecialist));
        Assert.Contains("reject", Actions(pendingForSpecialist));
        Assert.DoesNotContain("complete", Actions(pendingForSpecialist));

        var accepted = await PostAsync(specialist.Client, id, "accept", new { version = Version(booked) });
        Assert.Equal("accepted", accepted["status"]!.GetValue<string>());

        harness.Clock.Set(startsAt.AddMinutes(5));
        var completed = await PostAsync(specialist.Client, id, "complete", CompletePayload(Version(accepted)));
        Assert.Equal("completed", completed["status"]!.GetValue<string>());
        Assert.Null(completed["record"]);
        var completedForPatient = await GetAsync(patient.Client, id);
        Assert.Contains("survey", Actions(completedForPatient));

        var surveyed = await PostAsync(patient.Client, id, "survey", new
        {
            survey = new { overall = 5, punctuality = "onTime", highlights = new[] { "kindness" }, recommendScore = 9, comment = "Volvería" },
            version = Version(completed),
        });
        Assert.Equal(5, surveyed["survey"]!["overall"]!.GetValue<int>());
        Assert.DoesNotContain("survey", Actions(surveyed));
        Assert.Contains("viewReview", Actions(surveyed));
    }

    [Fact]
    public async Task Completing_keeps_the_values_of_the_fields_the_clinic_defined()
    {
        var (specialist, _, _, startsAt, booked) = await SetupAsync();
        var admin = await harness.LoginAsync(ClinicHarness.AdminEmail, ClinicHarness.AdminPassword);
        using var created = await admin.PostJsonAsync("/api/v1/record-fields", new { label = "Saturación", kind = "number", min = 50, max = 100, unit = "%" });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var fieldId = (await created.ReadJsonAsync())["id"]!.GetValue<string>();
        var id = booked["id"]!.GetValue<string>();
        var accepted = await PostAsync(specialist.Client, id, "accept", new { version = Version(booked) });
        harness.Clock.Set(startsAt.AddMinutes(5));

        using var outOfRange = await specialist.Client.PostJsonAsync($"/api/v1/appointments/{id}/complete", new
        {
            review = "Consulta completa, sin novedades.",
            record = new { fields = new[] { new { fieldId, value = 140 } } },
            version = Version(accepted),
        });
        Assert.Equal(HttpStatusCode.BadRequest, outOfRange.StatusCode);
        Assert.Equal("Record.InvalidField", await outOfRange.ErrorCodeAsync());

        var completed = await PostAsync(specialist.Client, id, "complete", new
        {
            review = "Consulta completa, sin novedades.",
            record = new { fields = new[] { new { fieldId, value = 97 } } },
            version = Version(accepted),
        });

        var field = completed["record"]!["fields"]![0]!;
        Assert.Equal("Saturación", field["label"]!.GetValue<string>());
        Assert.Equal(97, field["value"]!.GetValue<decimal>());
    }

    [Fact]
    public async Task Completing_before_the_appointment_starts_returns_400_not_started_yet()
    {
        var (specialist, _, _, _, booked) = await SetupAsync();
        var id = booked["id"]!.GetValue<string>();
        var accepted = await PostAsync(specialist.Client, id, "accept", new { version = Version(booked) });

        using var response = await specialist.Client.PostJsonAsync($"/api/v1/appointments/{id}/complete", CompletePayload(Version(accepted)));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Appointment.NotStartedYet", await response.ErrorCodeAsync());
    }

    [Fact]
    public async Task Patient_cancelling_inside_the_notice_period_returns_400_too_late_and_the_specialist_can_still_cancel()
    {
        var (specialist, patient, _, startsAt, booked) = await SetupAsync();
        var id = booked["id"]!.GetValue<string>();
        harness.Clock.Set(startsAt.AddHours(-1));

        using var tooLate = await patient.Client.PostJsonAsync($"/api/v1/appointments/{id}/cancel", new { reason = "Imprevisto", version = Version(booked) });

        Assert.Equal(HttpStatusCode.BadRequest, tooLate.StatusCode);
        Assert.Equal("Appointment.TooLateToCancel", await tooLate.ErrorCodeAsync());

        var cancelled = await PostAsync(specialist.Client, id, "cancel", new { reason = "Agenda cerrada", version = Version(booked) });
        Assert.Equal("cancelled", cancelled["status"]!.GetValue<string>());
        Assert.Equal("specialist", cancelled["cancellation"]!["by"]!.GetValue<string>());
    }

    [Fact]
    public async Task Acting_with_a_stale_version_returns_409_appointment_conflict()
    {
        var (specialist, _, _, _, booked) = await SetupAsync();
        var id = booked["id"]!.GetValue<string>();

        using var stale = await specialist.Client.PostJsonAsync($"/api/v1/appointments/{id}/accept", new { version = Version(booked) + 7 });

        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        Assert.Equal("Appointment.Conflict", await stale.ErrorCodeAsync());

        var accepted = await PostAsync(specialist.Client, id, "accept", new { version = Version(booked) });
        Assert.Equal("accepted", accepted["status"]!.GetValue<string>());
    }

    [Fact]
    public async Task Rejected_appointment_shows_the_reason_to_the_patient()
    {
        var (specialist, patient, _, _, booked) = await SetupAsync();
        var id = booked["id"]!.GetValue<string>();

        var rejected = await PostAsync(specialist.Client, id, "reject", new { reason = "Sin cupo", version = Version(booked) });
        Assert.Equal("rejected", rejected["status"]!.GetValue<string>());

        var seenByPatient = await GetAsync(patient.Client, id);
        Assert.Equal("rejected", seenByPatient["status"]!.GetValue<string>());
        Assert.Equal("Sin cupo", seenByPatient["rejection"]!["reason"]!.GetValue<string>());
        Assert.DoesNotContain("cancel", Actions(seenByPatient));
    }

    private async Task<(Person Specialist, Person Patient, Guid SpecialtyId, DateTimeOffset StartsAt, JsonNode Booked)> SetupAsync()
    {
        var admin = await harness.StartAsync();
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

    private static object CompletePayload(int version) => new
    {
        review = "Consulta completa, sin novedades.",
        record = new { fields = Array.Empty<object>() },
        version,
    };
}
