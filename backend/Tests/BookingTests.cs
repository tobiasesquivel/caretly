using System.Net;
using Clinica.Tests.Support;

namespace Clinica.Tests;

[Collection(ClinicaCollection.Name)]
public sealed class BookingTests(ClinicaFixture fixture)
{
    private readonly ClinicHarness harness = new(fixture);

    [Fact]
    public async Task Repeating_a_booking_with_the_same_idempotency_key_replays_the_first_response()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);
        await harness.SetWeekdaysScheduleAsync(specialist, specialtyId);
        var patient = await harness.NewActivePatientAsync();
        var startsAt = await harness.FirstAvailableSlotAsync(patient.Client, specialist.Id, specialtyId);
        var key = Guid.NewGuid().ToString();

        using var first = await harness.BookAsync(patient.Client, specialist.Id, specialtyId, startsAt, key);
        using var replay = await harness.BookAsync(patient.Client, specialist.Id, specialtyId, startsAt, key);

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.Created, replay.StatusCode);
        Assert.True(replay.Headers.TryGetValues("Idempotent-Replayed", out var replayed));
        Assert.Equal("true", replayed!.Single());
        var firstBody = await first.ReadJsonAsync();
        var replayBody = await replay.ReadJsonAsync();
        Assert.Equal(firstBody["id"]!.GetValue<string>(), replayBody["id"]!.GetValue<string>());

        using var mine = await patient.Client.GetAsync("/api/v1/appointments?view=all&limit=100");
        var items = (await mine.ReadJsonAsync())["items"]!.AsArray();
        Assert.Single(items);
    }

    [Fact]
    public async Task A_signed_in_patient_books_without_a_captcha_even_when_the_clinic_requires_one_to_sign_up()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);
        await harness.SetWeekdaysScheduleAsync(specialist, specialtyId);
        var patient = await harness.NewActivePatientAsync();
        await harness.ConfigureClinicAsync(admin, clinic => clinic["captchaEnabled"] = true);
        var startsAt = await harness.FirstAvailableSlotAsync(patient.Client, specialist.Id, specialtyId);

        using var booked = await harness.BookAsync(patient.Client, specialist.Id, specialtyId, startsAt);

        Assert.Equal(HttpStatusCode.Created, booked.StatusCode);
    }

    [Fact]
    public async Task Two_patients_booking_the_same_slot_at_once_create_one_appointment_and_one_slot_taken()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);
        await harness.SetWeekdaysScheduleAsync(specialist, specialtyId);
        var first = await harness.NewActivePatientAsync();
        var second = await harness.NewActivePatientAsync();
        var startsAt = await harness.FirstAvailableSlotAsync(first.Client, specialist.Id, specialtyId);

        var responses = await Task.WhenAll(
            harness.BookAsync(first.Client, specialist.Id, specialtyId, startsAt),
            harness.BookAsync(second.Client, specialist.Id, specialtyId, startsAt));

        try
        {
            var statuses = responses.Select(r => r.StatusCode).OrderBy(s => (int)s).ToArray();
            Assert.Equal([HttpStatusCode.Created, HttpStatusCode.Conflict], statuses);
            var loser = responses.Single(r => r.StatusCode == HttpStatusCode.Conflict);
            Assert.Equal("Appointment.SlotTaken", await loser.ErrorCodeAsync());
        }
        finally
        {
            foreach (var response in responses)
            {
                response.Dispose();
            }
        }
    }

    [Fact]
    public async Task Patient_cannot_read_or_cancel_another_patients_appointment()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);
        await harness.SetWeekdaysScheduleAsync(specialist, specialtyId);
        var owner = await harness.NewActivePatientAsync();
        var stranger = await harness.NewActivePatientAsync();
        var booked = await harness.BookedAsync(owner, specialist.Id, specialtyId, await harness.FirstAvailableSlotAsync(owner.Client, specialist.Id, specialtyId));
        var id = booked["id"]!.GetValue<string>();

        using var read = await stranger.Client.GetAsync($"/api/v1/appointments/{id}");
        Assert.Equal(HttpStatusCode.NotFound, read.StatusCode);
        Assert.Equal("Appointment.NotFound", await read.ErrorCodeAsync());

        using var cancel = await stranger.Client.PostJsonAsync($"/api/v1/appointments/{id}/cancel", new { reason = "No es mío", version = 0 });
        Assert.Equal(HttpStatusCode.NotFound, cancel.StatusCode);
    }

    [Fact]
    public async Task Booking_a_time_the_schedule_does_not_offer_returns_400_slot_unavailable()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var specialist = await harness.NewSpecialistAsync(admin, specialtyId);
        await harness.SetWeekdaysScheduleAsync(specialist, specialtyId);
        var patient = await harness.NewActivePatientAsync();
        var sunday = DateOnly.FromDateTime(harness.Clock.GetUtcNow().UtcDateTime.AddDays(1));
        while (sunday.DayOfWeek != DayOfWeek.Sunday)
        {
            sunday = sunday.AddDays(1);
        }

        using var response = await harness.BookAsync(patient.Client, specialist.Id, specialtyId, new DateTimeOffset(sunday.ToDateTime(new TimeOnly(11, 0)), TimeSpan.FromHours(-3)));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Appointment.SlotUnavailable", await response.ErrorCodeAsync());
    }
}
