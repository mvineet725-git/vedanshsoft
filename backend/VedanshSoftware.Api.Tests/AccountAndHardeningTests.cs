using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using VedanshSoftware.Api.Services;
using Xunit;

namespace VedanshSoftware.Api.Tests;

/// <summary>Roadmap R-29: an admin can change their password; tokens last an hour by default.</summary>
public class ChangePasswordTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    public ChangePasswordTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public void Tokens_expire_after_one_hour_unless_configured_otherwise()
    {
        new JwtOptions().ExpiryMinutes.Should().Be(60);
    }

    [Fact]
    public async Task Changing_the_password_requires_sign_in()
    {
        var response = await _factory.CreateClient().PostAsJsonAsync("/api/auth/change-password",
            new { currentPassword = "x", newPassword = "Another-Passw0rd!" });
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Staff_can_change_their_password_and_only_the_new_one_works_afterwards()
    {
        await TestHelpers.SeedAdminAndStaffAsync(_factory);
        var client = await SignedInClientAsync(TestHelpers.TestStaffEmail, TestHelpers.TestStaffPassword);

        var wrongCurrent = await client.PostAsJsonAsync("/api/auth/change-password",
            new { currentPassword = "Not-The-Passw0rd!", newPassword = "Brand-New-Passw0rd!" });
        wrongCurrent.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var tooWeak = await client.PostAsJsonAsync("/api/auth/change-password",
            new { currentPassword = TestHelpers.TestStaffPassword, newPassword = "alllowercase" });
        tooWeak.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var changed = await client.PostAsJsonAsync("/api/auth/change-password",
            new { currentPassword = TestHelpers.TestStaffPassword, newPassword = "Brand-New-Passw0rd!" });
        changed.StatusCode.Should().Be(HttpStatusCode.OK);

        (await client.GetAsync("/api/enquiries")).StatusCode
            .Should().Be(HttpStatusCode.Unauthorized, "sessions from before the change have ended");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer",
            (await changed.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString());
        (await client.GetAsync("/api/enquiries")).StatusCode
            .Should().Be(HttpStatusCode.OK, "whoever changed the password stays signed in");

        var anonymous = _factory.CreateClient();
        (await anonymous.PostAsJsonAsync("/api/auth/login",
            new { email = TestHelpers.TestStaffEmail, password = TestHelpers.TestStaffPassword })).StatusCode
            .Should().Be(HttpStatusCode.Unauthorized);
        (await anonymous.PostAsJsonAsync("/api/auth/login",
            new { email = TestHelpers.TestStaffEmail, password = "Brand-New-Passw0rd!" })).StatusCode
            .Should().Be(HttpStatusCode.OK);
    }

    private async Task<HttpClient> SignedInClientAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var login = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        login.EnsureSuccessStatusCode();
        var token = (await login.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }
}

/// <summary>Boots the app as if behind a trusted proxy at 10.0.0.5 (roadmap R-18).</summary>
public class BehindProxyFactory : CustomWebApplicationFactory
{
    private int _nextVisitor;

    /// <summary>
    /// A client whose every request comes from a different visitor IP, so tests that submit
    /// many inquiries are not stopped by the per-visitor rate limit.
    /// </summary>
    public HttpClient CreateClientWithNewVisitorPerRequest() =>
        CreateDefaultClient(new NewVisitorPerRequestHandler(() => Interlocked.Increment(ref _nextVisitor)));

    private sealed class NewVisitorPerRequestHandler(Func<int> next) : DelegatingHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            var n = next();
            request.Headers.Add("X-Forwarded-For", $"198.51.{n / 250}.{n % 250 + 1}");
            return base.SendAsync(request, ct);
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("ForwardedHeaders:KnownProxies:0", "10.0.0.5");
        builder.ConfigureServices(services => services.AddTransient<IStartupFilter, ProxyAddressStartupFilter>());
    }

    private sealed class ProxyAddressStartupFilter : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
        {
            app.Use((context, nextMiddleware) =>
            {
                context.Connection.RemoteIpAddress = IPAddress.Parse("10.0.0.5");
                return nextMiddleware(context);
            });
            next(app);
        };
    }
}

/// <summary>Roadmap R-18: rate limits count each real visitor, not the proxy.</summary>
public class ForwardedHeadersTests : IClassFixture<BehindProxyFactory>
{
    private readonly BehindProxyFactory _factory;

    public ForwardedHeadersTests(BehindProxyFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Rate_limit_is_per_visitor_behind_a_trusted_proxy()
    {
        var client = _factory.CreateClient();

        async Task<HttpStatusCode> SubmitFrom(string visitorIp, int n)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, "/api/enquiries")
            {
                Content = JsonContent.Create(TestHelpers.ValidEnquiryPayload(n.ToString()) with { MobileNumber = $"97{n:D8}" })
            };
            request.Headers.Add("X-Forwarded-For", visitorIp);
            return (await client.SendAsync(request)).StatusCode;
        }

        for (var i = 1; i <= 5; i++)
        {
            (await SubmitFrom("203.0.113.10", i)).Should().Be(HttpStatusCode.OK);
        }

        (await SubmitFrom("203.0.113.10", 6)).Should().Be(HttpStatusCode.TooManyRequests, "the same visitor hit the limit");
        (await SubmitFrom("203.0.113.20", 7)).Should().Be(HttpStatusCode.OK, "a different visitor behind the same proxy is not blocked");
    }
}

/// <summary>Roadmap R-18: the health check reports the database too.</summary>
public class DatabaseHealthTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    public DatabaseHealthTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Health_is_healthy_when_the_database_answers()
    {
        var response = await _factory.CreateClient().GetAsync("/api/health");
        response.StatusCode.Should().Be(HttpStatusCode.OK);
        (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("status").GetString().Should().Be("healthy");
    }
}
