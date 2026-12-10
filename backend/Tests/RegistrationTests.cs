using System.Net;
using Clinica.Tests.Support;

namespace Clinica.Tests;

[Collection(ClinicaCollection.Name)]
public sealed class RegistrationTests(ClinicaFixture fixture)
{
    private readonly ClinicHarness harness = new(fixture);

    [Fact]
    public async Task Patient_registration_with_a_photo_opens_a_session_and_stores_the_avatar()
    {
        await harness.StartAsync();

        var patient = await harness.NewActivePatientAsync();

        using var me = await patient.Client.GetAsync("/api/v1/auth/me");
        Assert.Equal(HttpStatusCode.OK, me.StatusCode);
        var body = await me.ReadJsonAsync();
        Assert.Equal("patient", body["role"]!.GetValue<string>());
        Assert.Equal("active", body["status"]!.GetValue<string>());
        Assert.False(string.IsNullOrEmpty(body["avatarUrl"]?.GetValue<string>()));
    }

    [Fact]
    public async Task Patient_registration_without_a_photo_opens_a_session_with_no_avatar()
    {
        var admin = await harness.StartAsync();
        var insuranceId = await harness.FirstInsuranceIdAsync(admin);
        using var client = harness.NewClient();

        var registered = await harness.RegisterPatientAsync(client, ClinicHarness.NewPatientEmail(), insuranceId, withPhoto: false);

        Assert.Equal("active", registered["status"]!.GetValue<string>());
        Assert.Null(registered["me"]!["avatarUrl"]);
    }

    [Fact]
    public async Task Patient_registration_waits_for_the_emailed_code_when_verification_is_required()
    {
        var admin = await harness.StartAsync(clinic => clinic["requireEmailVerification"] = true);
        var insuranceId = await harness.FirstInsuranceIdAsync(admin);
        using var client = harness.NewClient();
        var email = ClinicHarness.NewPatientEmail();

        var registered = await harness.RegisterPatientAsync(client, email, insuranceId);

        Assert.Equal("pendingVerification", registered["status"]!.GetValue<string>());
        Assert.Null(registered["me"]);

        using var early = await client.PostJsonAsync("/api/v1/auth/login", new { email, password = ClinicHarness.Password });
        Assert.Equal(HttpStatusCode.Forbidden, early.StatusCode);
        Assert.Equal("Auth.EmailNotVerified", await early.ErrorCodeAsync());

        using var wrong = await client.PostJsonAsync("/api/v1/auth/verification/confirm", new { email, code = "000000" });
        Assert.Equal(HttpStatusCode.BadRequest, wrong.StatusCode);
        Assert.Equal("Auth.InvalidCode", await wrong.ErrorCodeAsync());

        var code = await EmailOutbox.LatestVerificationCodeAsync(harness.ConnectionString, email, TestContext.Current.CancellationToken);
        using var confirmed = await client.PostJsonAsync("/api/v1/auth/verification/confirm", new { email, code });

        Assert.Equal(HttpStatusCode.OK, confirmed.StatusCode);
        var body = await confirmed.ReadJsonAsync();
        Assert.Equal("active", body["status"]!.GetValue<string>());
        using var me = await client.GetAsync("/api/v1/auth/me");
        Assert.Equal(HttpStatusCode.OK, me.StatusCode);
    }
}
