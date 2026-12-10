using System.Net;
using Clinica.Tests.Support;

namespace Clinica.Tests;

[Collection(ClinicaCollection.Name)]
public sealed class AuthenticationTests(ClinicaFixture fixture)
{
    private readonly ClinicHarness harness = new(fixture);

    [Fact]
    public async Task Login_with_an_unknown_email_returns_401_invalid_credentials()
    {
        await harness.StartAsync();
        using var client = harness.NewClient();

        using var response = await client.PostJsonAsync("/api/v1/auth/login", new { email = "nadie@clinica-test.com", password = ClinicHarness.Password });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("Auth.InvalidCredentials", await response.ErrorCodeAsync());
    }

    [Fact]
    public async Task Login_with_a_wrong_password_returns_401_invalid_credentials()
    {
        await harness.StartAsync();
        var patient = await harness.NewActivePatientAsync();
        using var client = harness.NewClient();

        using var response = await client.PostJsonAsync("/api/v1/auth/login", new { email = patient.Email, password = "otra-clave-1" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("Auth.InvalidCredentials", await response.ErrorCodeAsync());
    }

    [Fact]
    public async Task Specialist_waiting_for_approval_gets_403_until_the_admin_enables_the_account()
    {
        var admin = await harness.StartAsync();
        var (specialtyId, _) = await harness.FirstSpecialtyAsync(admin);
        var (email, _) = await harness.RegisterSpecialistAsync(specialtyId);
        using var pending = harness.NewClient();

        using var blocked = await pending.PostJsonAsync("/api/v1/auth/login", new { email, password = ClinicHarness.Password });

        Assert.Equal(HttpStatusCode.Forbidden, blocked.StatusCode);
        Assert.Equal("Auth.PendingApproval", await blocked.ErrorCodeAsync());

        var accountId = await harness.FindUserIdAsync(admin, email);
        using var approved = await harness.SetStatusAsync(admin, accountId, "active");
        Assert.Equal(HttpStatusCode.OK, approved.StatusCode);

        using var allowed = await pending.PostJsonAsync("/api/v1/auth/login", new { email, password = ClinicHarness.Password });
        Assert.Equal(HttpStatusCode.OK, allowed.StatusCode);
        var me = await allowed.ReadJsonAsync();
        Assert.Equal("specialist", me["role"]!.GetValue<string>());
        Assert.Equal("active", me["status"]!.GetValue<string>());
    }

    [Fact]
    public async Task Write_without_the_csrf_header_returns_403_csrf_invalid()
    {
        await harness.StartAsync();
        using var client = harness.NewClient();

        using var response = await client.PostWithoutCsrfHeaderAsync("/api/v1/auth/login", new { email = ClinicHarness.AdminEmail, password = ClinicHarness.AdminPassword });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("Csrf.Invalid", await response.ErrorCodeAsync());
    }

    [Fact]
    public async Task Write_with_a_csrf_header_that_does_not_match_the_cookie_returns_403_csrf_invalid()
    {
        await harness.StartAsync();
        using var client = harness.NewClient();

        using var response = await client.PostWithCsrfHeaderAsync("/api/v1/auth/login", "token-inventado", new { email = ClinicHarness.AdminEmail, password = ClinicHarness.AdminPassword });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("Csrf.Invalid", await response.ErrorCodeAsync());
    }

    [Fact]
    public async Task Logout_ends_the_session_on_the_server()
    {
        await harness.StartAsync();
        var patient = await harness.NewActivePatientAsync();

        using var me = await patient.Client.GetAsync("/api/v1/auth/me");
        Assert.Equal(HttpStatusCode.OK, me.StatusCode);

        using var logout = await patient.Client.PostJsonAsync("/api/v1/auth/logout");
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);

        using var after = await patient.Client.GetAsync("/api/v1/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, after.StatusCode);
    }
}
