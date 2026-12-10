using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Text.Json.Nodes;

namespace Clinica.Tests.Support;

public sealed class ClinicHarness(ClinicaFixture fixture)
{
    public const string AdminEmail = "admin@clinica.local";
    public const string AdminPassword = "Admin1234";
    public const string Password = "Clave1234";

    private static readonly byte[] PngPixel = Convert.FromBase64String(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==");
    private static int sequence;

    public ClinicaFactory Factory => fixture.Factory;

    public TestClock Clock => fixture.Clock;

    public QueryCounter Queries => fixture.Queries;

    public string ConnectionString => fixture.ConnectionString;

    public async Task<ApiClient> StartAsync(Action<JsonObject>? adjustClinic = null)
    {
        Clock.Set(DateTimeOffset.UtcNow);
        var admin = await LoginAsync(AdminEmail, AdminPassword);
        await ConfigureClinicAsync(admin, adjustClinic);
        return admin;
    }

    public ApiClient NewClient() => new(Factory);

    public async Task<List<string>> SubjectsToAsync(string email) =>
        [.. (await EmailOutbox.MessagesToAsync(ConnectionString, email, TestContext.Current.CancellationToken)).Select(m => m.Subject)];

    public async Task<ApiClient> LoginAsync(string email, string password)
    {
        var client = NewClient();
        using var response = await client.PostJsonAsync("/api/v1/auth/login", new { email, password });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return client;
    }

    public async Task ConfigureClinicAsync(ApiClient admin, Action<JsonObject>? adjust = null)
    {
        using var current = await admin.GetAsync("/api/v1/clinic");
        var clinic = (JsonObject)await current.ReadJsonAsync();
        clinic.Remove("logoUrl");
        clinic.Remove("demoEnabled");
        clinic["captchaEnabled"] = false;
        clinic["requireEmailVerification"] = false;
        clinic["requireSpecialistApproval"] = true;
        clinic["allowPatientRegistration"] = true;
        clinic["allowSpecialistRegistration"] = true;
        clinic["cancellationNoticeHours"] = 24;
        clinic["reminderHours"] = 24;
        clinic["bookingWindowDays"] = 15;
        clinic["minAppointmentMinutes"] = 30;
        clinic["openingHours"] = new JsonArray(Enumerable.Range(0, 7).Select(day => (JsonNode)new JsonObject
        {
            ["day"] = day,
            ["isOpen"] = true,
            ["opens"] = "08:00",
            ["closes"] = "20:00",
        }).ToArray());
        adjust?.Invoke(clinic);
        using var saved = await admin.PutJsonAsync("/api/v1/clinic", clinic);
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
    }

    public async Task<Person> NewActivePatientAsync(string? lastName = null)
    {
        var client = NewClient();
        var insuranceId = await FirstInsuranceIdAsync(client);
        var email = NewPatientEmail();
        var body = await RegisterPatientAsync(client, email, insuranceId, lastName);
        return new Person(Guid.Parse(body["me"]!["id"]!.GetValue<string>()), email, client);
    }

    public async Task<JsonNode> RegisterPatientAsync(ApiClient client, string email, Guid insuranceId, string? lastName = null, bool withPhoto = true)
    {
        var id = NextId();
        var form = CommonForm("patient", id, email, lastName ?? $"Paciente{id}", withPhoto);
        form.Add(new StringContent(insuranceId.ToString()), "insuranceId");
        form.Add(new StringContent($"OS-{id}"), "insuranceNumber");
        using var response = await client.PostFormAsync("/api/v1/auth/register", form);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await response.ReadJsonAsync();
    }

    public async Task<(string Email, ApiClient Client)> RegisterSpecialistAsync(Guid specialtyId)
    {
        var client = NewClient();
        var email = NewSpecialistEmail();
        var id = NextId();
        var form = CommonForm("specialist", id, email, $"Especialista{id}");
        form.Add(new StringContent($"[{{\"specialtyId\":\"{specialtyId}\"}}]"), "specialties");
        form.Add(new StringContent("Atiende con calma."), "bio");
        using var response = await client.PostFormAsync("/api/v1/auth/register", form);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (email, client);
    }

    public async Task<Person> NewSpecialistAsync(ApiClient admin, Guid specialtyId)
    {
        var (email, _) = await RegisterSpecialistAsync(specialtyId);
        var accountId = await FindUserIdAsync(admin, email);
        using var approved = await SetStatusAsync(admin, accountId, "active");
        Assert.Equal(HttpStatusCode.OK, approved.StatusCode);
        var signedIn = await LoginAsync(email, Password);
        return new Person(accountId, email, signedIn);
    }

    public async Task<Guid> FindUserIdAsync(ApiClient admin, string email)
    {
        using var response = await admin.GetAsync($"/api/v1/users?q={Uri.EscapeDataString(email)}");
        var body = await response.ReadJsonAsync();
        var row = body["items"]!.AsArray().Single(u => u!["email"]!.GetValue<string>() == email);
        return Guid.Parse(row!["id"]!.GetValue<string>());
    }

    public Task<HttpResponseMessage> SetStatusAsync(ApiClient admin, Guid userId, string status) =>
        admin.PutJsonAsync($"/api/v1/users/{userId}/status", new { status });

    public async Task<(Guid Id, int Minutes)> FirstSpecialtyAsync(ApiClient client)
    {
        using var response = await client.GetAsync("/api/v1/specialties");
        var first = (await response.ReadJsonAsync()).AsArray().First(s => s!["isActive"]!.GetValue<bool>())!;
        return (Guid.Parse(first["id"]!.GetValue<string>()), first["defaultMinutes"]!.GetValue<int>());
    }

    public async Task<Guid> FirstInsuranceIdAsync(ApiClient client)
    {
        using var response = await client.GetAsync("/api/v1/insurances");
        var first = (await response.ReadJsonAsync()).AsArray().First(i => i!["isActive"]!.GetValue<bool>())!;
        return Guid.Parse(first["id"]!.GetValue<string>());
    }

    public async Task SetWeekdaysScheduleAsync(Person specialist, Guid specialtyId, string starts = "08:00", string ends = "12:00")
    {
        using var current = await specialist.Client.GetAsync("/api/v1/schedules/me");
        var version = (await current.ReadJsonAsync())["version"]!.GetValue<int>();
        var windows = Enumerable.Range(1, 5).Select(day => new { day, starts, ends, specialtyId }).ToArray();
        using var saved = await specialist.Client.PutJsonAsync("/api/v1/schedules/me", new { windows, timeOff = Array.Empty<object>(), version });
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
    }

    public async Task<DateTimeOffset> FirstAvailableSlotAsync(ApiClient patient, Guid specialistId, Guid specialtyId)
    {
        var earliest = Clock.GetUtcNow().AddHours(48);
        return (await AvailableSlotsAsync(patient, specialistId, specialtyId)).First(slot => slot >= earliest);
    }

    public async Task<List<DateTimeOffset>> AvailableSlotsAsync(ApiClient client, Guid specialistId, Guid specialtyId)
    {
        using var response = await client.GetAsync($"/api/v1/specialists/{specialistId}/slots?specialtyId={specialtyId}");
        var body = await response.ReadJsonAsync();
        return body["days"]!.AsArray()
            .SelectMany(day => day!["slots"]!.AsArray())
            .Where(slot => slot!["available"]!.GetValue<bool>())
            .Select(slot => DateTimeOffset.Parse(slot!["startsAt"]!.GetValue<string>(), CultureInfo.InvariantCulture))
            .ToList();
    }

    public Task<HttpResponseMessage> BookAsync(ApiClient client, Guid specialistId, Guid specialtyId, DateTimeOffset startsAt, string? idempotencyKey = null, Guid? patientId = null) =>
        client.PostJsonAsync(
            "/api/v1/appointments",
            new { specialistId, specialtyId, startsAt = Iso(startsAt), patientId },
            idempotencyKey);

    public async Task<JsonNode> BookedAsync(Person patient, Guid specialistId, Guid specialtyId, DateTimeOffset startsAt)
    {
        using var response = await BookAsync(patient.Client, specialistId, specialtyId, startsAt);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await response.ReadJsonAsync();
    }

    public static string Iso(DateTimeOffset value) =>
        value.ToUniversalTime().ToString("yyyy-MM-dd'T'HH:mm:ss'Z'", CultureInfo.InvariantCulture);

    public static string NewPatientEmail() => $"paciente{NextId()}@clinica-test.com";

    public static string NewSpecialistEmail() => $"especialista{NextId()}@clinica-test.com";

    private static MultipartFormDataContent CommonForm(string role, int id, string email, string lastName, bool withPhoto = true)
    {
        var form = new MultipartFormDataContent
        {
            { new StringContent(role), "role" },
            { new StringContent("Nombre"), "firstName" },
            { new StringContent(lastName), "lastName" },
            { new StringContent((20_000_000 + id).ToString(CultureInfo.InvariantCulture)), "nationalId" },
            { new StringContent("1990-05-10"), "birthDate" },
            { new StringContent(email), "email" },
            { new StringContent(Password), "password" },
            { new StringContent("es"), "language" },
        };
        if (withPhoto)
        {
            form.Add(Png(), "avatar", "avatar.png");
        }

        return form;
    }

    private static ByteArrayContent Png()
    {
        var content = new ByteArrayContent(PngPixel);
        content.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        return content;
    }

    private static int NextId() => Interlocked.Increment(ref sequence);
}
