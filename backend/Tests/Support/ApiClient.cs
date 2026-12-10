using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace Clinica.Tests.Support;

public sealed class ApiClient : IDisposable
{
    public const string CookieName = "XSRF-TOKEN";
    public const string HeaderName = "X-XSRF-TOKEN";

    private static readonly Uri BaseUri = new("http://localhost");
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private readonly CookieContainer jar = new();
    private readonly HttpClient http;

    public ApiClient(ClinicaFactory factory)
    {
        http = new HttpClient(new CookieJarHandler(jar, factory.Server.CreateHandler())) { BaseAddress = BaseUri };
    }

    public Task<HttpResponseMessage> GetAsync(string path) => http.GetAsync(path);

    public Task<HttpResponseMessage> PostJsonAsync(string path, object? body = null, string? idempotencyKey = null) =>
        SendWriteAsync(HttpMethod.Post, path, body is null ? null : JsonContent.Create(body, options: Json), idempotencyKey);

    public Task<HttpResponseMessage> PutJsonAsync(string path, object body) =>
        SendWriteAsync(HttpMethod.Put, path, JsonContent.Create(body, options: Json));

    public Task<HttpResponseMessage> PostFormAsync(string path, HttpContent form) =>
        SendWriteAsync(HttpMethod.Post, path, form);

    public Task<HttpResponseMessage> PutFormAsync(string path, HttpContent form) =>
        SendWriteAsync(HttpMethod.Put, path, form);

    public Task<HttpResponseMessage> DeleteAsync(string path) =>
        SendWriteAsync(HttpMethod.Delete, path, null);

    public async Task<HttpResponseMessage> PostWithoutCsrfHeaderAsync(string path, object body)
    {
        await EnsureCsrfCookieAsync();
        using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = JsonContent.Create(body, options: Json) };
        return await http.SendAsync(request);
    }

    public async Task<HttpResponseMessage> PostWithCsrfHeaderAsync(string path, string headerValue, object body)
    {
        await EnsureCsrfCookieAsync();
        using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = JsonContent.Create(body, options: Json) };
        request.Headers.Add(HeaderName, headerValue);
        return await http.SendAsync(request);
    }

    public string? CsrfToken => jar.GetCookies(BaseUri)[CookieName]?.Value;

    public bool HasSessionCookie => jar.GetCookies(BaseUri)[SessionCookie] is not null;

    private const string SessionCookie = "clinica.session";

    private async Task<HttpResponseMessage> SendWriteAsync(HttpMethod method, string path, HttpContent? content, string? idempotencyKey = null)
    {
        await EnsureCsrfCookieAsync();
        using var request = new HttpRequestMessage(method, path) { Content = content };
        request.Headers.Add(HeaderName, CsrfToken);
        if (idempotencyKey is not null)
        {
            request.Headers.Add("Idempotency-Key", idempotencyKey);
        }

        return await http.SendAsync(request);
    }

    private async Task EnsureCsrfCookieAsync()
    {
        if (string.IsNullOrEmpty(CsrfToken))
        {
            using var response = await http.GetAsync("/api/v1/auth/csrf");
            response.EnsureSuccessStatusCode();
        }
    }

    public void Dispose() => http.Dispose();
}
