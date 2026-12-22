using System.Net;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using VedanshSoftware.Api.Common;
using VedanshSoftware.Api.Data;
using VedanshSoftware.Api.Models;
using VedanshSoftware.Api.Services;

namespace VedanshSoftware.Api.Tests;

/// <summary>The real email service, pointed at a local port where nothing listens.</summary>
public class RealEmailTests
{
    private sealed class DeadMailServerFactory(bool configured) : BehindProxyFactory
    {
        public List<string> Logs { get; } = [];

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            var listener = new TcpListener(IPAddress.Loopback, 0);
            listener.Start();
            var closedPort = ((IPEndPoint)listener.LocalEndpoint).Port;
            listener.Stop();
            builder.UseSetting("Email:Enabled", configured.ToString());
            builder.UseSetting("Email:SmtpHost", "127.0.0.1");
            builder.UseSetting("Email:SmtpPort", closedPort.ToString());
            builder.UseSetting("Email:SmtpPassword", configured ? "not-a-real-password" : "");
            // With email set up, the test runs the pass itself.
            builder.UseSetting("Notifications:BackgroundSending", (!configured).ToString());
            builder.ConfigureLogging(logging => logging.AddProvider(new ListLogger(Logs)));
        }
    }

    [Fact]
    public async Task A_failed_email_is_not_recorded_as_sent_and_the_log_names_nobody()
    {
        using var factory = new DeadMailServerFactory(configured: true);
        (await factory.CreateClientWithNewVisitorPerRequest().PostAsJsonAsync("/api/enquiries", TestHelpers.ValidEnquiryPayload("1")))
            .EnsureSuccessStatusCode();

        await factory.Services.GetRequiredService<EnquiryNotificationWorker>().SendPendingAsync(CancellationToken.None);

        var enquiry = await OnlyEnquiryAsync(factory);
        enquiry.OwnerNotifiedAt.Should().BeNull();
        enquiry.VisitorConfirmedAt.Should().BeNull();
        enquiry.NotificationAttempts.Should().Be(1);
        enquiry.NextNotificationAttemptAt.Should().BeAfter(DateTime.UtcNow);
        lock (factory.Logs)
        {
            factory.Logs.Should().Contain(l => l.Contains(enquiry.EnquiryReferenceNumber));
            factory.Logs.Should().NotContain(l => l.Contains("visitor@test.local"));
        }
    }

    [Fact]
    public async Task Without_email_settings_enquiries_stay_pending_and_startup_reports_it()
    {
        using var factory = new DeadMailServerFactory(configured: false);
        (await factory.CreateClientWithNewVisitorPerRequest().PostAsJsonAsync("/api/enquiries", TestHelpers.ValidEnquiryPayload("1")))
            .EnsureSuccessStatusCode();
        await Task.Delay(300); // a running worker would have been woken by the new enquiry

        var enquiry = await OnlyEnquiryAsync(factory);
        enquiry.OwnerNotifiedAt.Should().BeNull();
        enquiry.NotificationAttempts.Should().Be(0);
        lock (factory.Logs) factory.Logs.Should().Contain(l => l.StartsWith("Error") && l.Contains("Email is not configured"));
    }

    private static async Task<ContactEnquiry> OnlyEnquiryAsync(CustomWebApplicationFactory factory)
    {
        using var scope = factory.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<AppDbContext>().ContactEnquiries.AsNoTracking().SingleAsync();
    }

    private sealed class ListLogger(List<string> logs) : ILoggerProvider, ILogger
    {
        public ILogger CreateLogger(string categoryName) => this;
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
        public bool IsEnabled(LogLevel logLevel) => true;
        public void Log<TState>(LogLevel level, EventId id, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            lock (logs) logs.Add($"{level} {formatter(state, exception)} {exception}");
        }
        public void Dispose() { }
    }
}

public class EmailQueueTests
{
    [Fact]
    public async Task Enquiries_waiting_for_a_retry_do_not_hold_up_a_new_one()
    {
        using var factory = new OutboxFactory();
        _ = factory.Services;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            for (var i = 0; i < 25; i++)
            {
                db.ContactEnquiries.Add(new ContactEnquiry
                {
                    EnquiryReferenceNumber = $"WAITING-{i}", FullName = "Test", MobileNumber = "+919000000000",
                    CreatedAt = DateTime.UtcNow.AddHours(-1), NotificationAttempts = 1,
                    NextNotificationAttemptAt = DateTime.UtcNow.AddMinutes(5)
                });
            }
            db.ContactEnquiries.Add(new ContactEnquiry { EnquiryReferenceNumber = "NEW", FullName = "Test", MobileNumber = "+919000000001" });
            await db.SaveChangesAsync();
        }

        await factory.Services.GetRequiredService<EnquiryNotificationWorker>().SendPendingAsync(CancellationToken.None);

        factory.Email.Sent.Should().Equal("owner:NEW");
    }
}

public class LeadRuleTests : IClassFixture<BehindProxyFactory>
{
    private readonly BehindProxyFactory _factory;

    public LeadRuleTests(BehindProxyFactory factory) => _factory = factory;

    [Fact]
    public async Task A_status_change_without_a_status_or_an_enquiry_without_a_product_is_rejected()
    {
        var admin = await TestHelpers.SignInAsync(_factory);
        var (id, _) = await SubmitAsync("9811000001");
        (await admin.PatchAsJsonAsync($"/api/enquiries/{id}/status", new { })).StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var payload = JsonSerializer.SerializeToNode(TestHelpers.ValidEnquiryPayload("2"), JsonSerializerOptions.Web)!.AsObject();
        payload.Remove("productInterestedIn");
        (await _factory.CreateClientWithNewVisitorPerRequest().PostAsJsonAsync("/api/enquiries", payload))
            .StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task A_corrected_enquiry_with_its_own_key_is_kept_and_the_public_lookup_shows_no_name()
    {
        var (first, _) = await SubmitAsync("9811000002", Guid.NewGuid());
        var (second, reference) = await SubmitAsync("9811000002", Guid.NewGuid());
        second.Should().NotBe(first);

        var lookup = await _factory.CreateClientWithNewVisitorPerRequest().GetStringAsync($"/api/enquiries/confirmation/{reference}");
        lookup.Should().NotContain("Test Visitor");
    }

    [Theory]
    [InlineData("98765 43210", "+919876543210")]
    [InlineData("09876543210", "+919876543210")]
    [InlineData("(+91) 98765-43210", "+919876543210")]
    [InlineData("+1 415-555-0123", "+14155550123")]
    public void Mobile_numbers_can_be_typed_with_spaces_and_hyphens(string raw, string stored)
    {
        PhoneNumber.IsValid(raw).Should().BeTrue();
        PhoneNumber.Normalize(raw).Should().Be(stored);
    }

    [Theory]
    [InlineData("2026-12-22T18:29:59Z", "2026-12-22")]
    [InlineData("2026-12-22T18:30:00Z", "2026-12-23")]
    public void Today_is_the_date_in_India(string utc, string date)
    {
        IndiaTime.DateAt(DateTime.Parse(utc).ToUniversalTime()).ToString("yyyy-MM-dd").Should().Be(date);
    }

    [Fact]
    public async Task Closed_leads_are_not_due_today()
    {
        var admin = await TestHelpers.SignInAsync(_factory);
        var today = IndiaTime.DateAt(DateTime.UtcNow).ToString("yyyy-MM-dd");
        var before = await DueTodayAsync(admin);
        var (id, _) = await SubmitAsync("9811000003");
        (await admin.PutAsJsonAsync($"/api/enquiries/{id}/follow-up", new { nextFollowUpDate = today })).EnsureSuccessStatusCode();
        (await DueTodayAsync(admin)).Should().Be(before + 1);
        (await admin.PatchAsJsonAsync($"/api/enquiries/{id}/status", new { status = 5, closedReason = 0 })).EnsureSuccessStatusCode();
        (await DueTodayAsync(admin)).Should().Be(before);
    }

    [Fact]
    public async Task Only_enquiries_closed_before_the_retention_period_lose_their_details()
    {
        using var factory = new BehindProxyFactory();
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        ContactEnquiry Lead(string name, EnquiryStatus status, int daysAgo) => new()
        {
            EnquiryReferenceNumber = name, FullName = name, MobileNumber = "+919000000000", Status = status,
            UpdatedAt = DateTime.UtcNow.AddDays(-daysAgo)
        };
        db.ContactEnquiries.AddRange(Lead("old closed", EnquiryStatus.Closed, 400), Lead("new closed", EnquiryStatus.Closed, 10),
            Lead("old open", EnquiryStatus.Contacted, 400), Lead("old customer", EnquiryStatus.Converted, 400));
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        var count = await scope.ServiceProvider.GetRequiredService<EnquiryService>()
            .AnonymiseClosedBeforeAsync(DateTime.UtcNow.AddDays(-365));

        count.Should().Be(1);
        (await db.ContactEnquiries.AsNoTracking().OrderBy(e => e.EnquiryId).Select(e => e.FullName).ToListAsync())
            .Should().Equal("Details removed", "new closed", "old open", "old customer");
    }

    private static async Task<int> DueTodayAsync(HttpClient admin) =>
        (await admin.GetFromJsonAsync<JsonElement>("/api/admin/dashboard-summary")).GetProperty("followUpsDueToday").GetInt32();

    private async Task<(int Id, string Reference)> SubmitAsync(string mobile, Guid? key = null)
    {
        var response = await _factory.CreateClientWithNewVisitorPerRequest().PostAsJsonAsync("/api/enquiries",
            TestHelpers.ValidEnquiryPayload("1") with { MobileNumber = mobile, SubmissionKey = key });
        response.EnsureSuccessStatusCode();
        var reference = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("enquiryReferenceNumber").GetString()!;
        using var scope = _factory.Services.CreateScope();
        var id = await scope.ServiceProvider.GetRequiredService<AppDbContext>().ContactEnquiries
            .Where(e => e.EnquiryReferenceNumber == reference).Select(e => e.EnquiryId).SingleAsync();
        return (id, reference);
    }
}

public class UserManagementTests : IClassFixture<BehindProxyFactory>
{
    private const string Password = "First-Passw0rd!";
    private readonly BehindProxyFactory _factory;

    public UserManagementTests(BehindProxyFactory factory) => _factory = factory;

    [Fact]
    public async Task Disabling_or_resetting_a_user_ends_their_session_at_once()
    {
        var admin = await TestHelpers.SignInAsync(_factory);
        var id = await CreateAsync(admin, "one@test.local");
        var user = await TestHelpers.SignInAsync(_factory, "one@test.local", Password);
        (await user.GetAsync("/api/enquiries")).StatusCode.Should().Be(HttpStatusCode.OK);

        (await admin.PostAsync($"/api/admin/users/{id}/disable", null)).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await user.GetAsync("/api/enquiries")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await LoginAsync("one@test.local", Password)).Should().Be(HttpStatusCode.Unauthorized);

        (await admin.PostAsync($"/api/admin/users/{id}/enable", null)).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await user.GetAsync("/api/enquiries")).StatusCode.Should().Be(HttpStatusCode.Unauthorized, "the old session stays ended");
        var again = await TestHelpers.SignInAsync(_factory, "one@test.local", Password);

        (await admin.PostAsJsonAsync($"/api/admin/users/{id}/reset-password", new { newPassword = "weak" }))
            .StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await again.GetAsync("/api/enquiries")).StatusCode.Should().Be(HttpStatusCode.OK, "a refused reset changes nothing");
        (await admin.PostAsJsonAsync($"/api/admin/users/{id}/reset-password", new { newPassword = "Second-Passw0rd!" }))
            .StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await again.GetAsync("/api/enquiries")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await LoginAsync("one@test.local", "Second-Passw0rd!")).Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task A_deleted_users_session_stops_working()
    {
        var admin = await TestHelpers.SignInAsync(_factory);
        var id = await CreateAsync(admin, "two@test.local");
        var user = await TestHelpers.SignInAsync(_factory, "two@test.local", Password);
        using (var scope = _factory.Services.CreateScope())
        {
            await scope.ServiceProvider.GetRequiredService<AppDbContext>().Users.Where(u => u.Id == id).ExecuteDeleteAsync();
        }
        (await user.GetAsync("/api/enquiries")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Staff_cannot_manage_users_or_remove_details_and_admins_cannot_lock_themselves_out()
    {
        var staff = await TestHelpers.SignInAsync(_factory, TestHelpers.TestStaffEmail, TestHelpers.TestStaffPassword);
        (await staff.GetAsync("/api/admin/users")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await staff.PostAsync("/api/enquiries/1/anonymise", null)).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await _factory.CreateClient().GetAsync("/api/admin/users")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        var admin = await TestHelpers.SignInAsync(_factory);
        var self = (await admin.GetFromJsonAsync<JsonElement>("/api/admin/users")).EnumerateArray()
            .Single(u => u.GetProperty("email").GetString() == TestHelpers.TestAdminEmail).GetProperty("id").GetString();
        (await admin.PostAsync($"/api/admin/users/{self}/disable", null)).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await admin.PostAsync("/api/admin/users/nobody/disable", null)).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task A_repeated_email_weak_password_or_unknown_role_is_rejected()
    {
        var admin = await TestHelpers.SignInAsync(_factory);
        async Task<string> Errors(string email, string password, string role)
        {
            var response = await admin.PostAsJsonAsync("/api/admin/users", new { email, displayName = "T", password, role });
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
            return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors").GetRawText();
        }
        (await Errors(TestHelpers.TestStaffEmail, Password, "Staff")).Should().Contain("Email").And.NotContain("Username");
        (await Errors("new@test.local", "weak", "Staff")).Should().Contain("Password");
        (await Errors("new@test.local", Password, "Owner")).Should().Contain("Role");
    }

    private static async Task<string> CreateAsync(HttpClient admin, string email)
    {
        var response = await admin.PostAsJsonAsync("/api/admin/users", new { email, displayName = "Test", password = Password, role = "Staff" });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetString()!;
    }

    private async Task<HttpStatusCode> LoginAsync(string email, string password) =>
        (await _factory.CreateClientWithNewVisitorPerRequest().PostAsJsonAsync("/api/auth/login", new { email, password })).StatusCode;
}

public class StartupAndMigrationTests
{
    private sealed class SettingsFactory(string environment, string provider, string? sqlServer) : CustomWebApplicationFactory
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.UseEnvironment(environment);
            builder.UseSetting("DatabaseProvider", provider);
            builder.UseSetting("ConnectionStrings:SqlServer", sqlServer);
        }
    }

    [Theory]
    [InlineData("Production", "Sqlite", "*SQLite is for development only*")]
    [InlineData("Production", "SqlServer", "*ConnectionStrings:SqlServer is not set*")]
    [InlineData("Development", "Postgres", "*must be SqlServer or Sqlite*")]
    public void The_api_refuses_to_start_with_unsafe_database_settings(string environment, string provider, string message)
    {
        using var factory = new SettingsFactory(environment, provider, "");
        var start = () => factory.CreateClient();
        start.Should().Throw<InvalidOperationException>().WithMessage(message);
    }

    [Fact]
    public async Task Upgrading_keeps_existing_enquiries_with_their_notes_and_history_and_can_be_undone()
    {
        var path = Path.Combine(Path.GetTempPath(), $"vsite-upgrade-{Guid.NewGuid():N}.db");
        try
        {
            var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlite($"Data Source={path};Pooling=False").Options;
            await using var db = new AppDbContext(options);
            var migrator = db.GetService<IMigrator>();
            await migrator.MigrateAsync("AddLeadTrackingAndEmailOutbox");
            await db.Database.ExecuteSqlRawAsync("""
                INSERT INTO ContactEnquiries (EnquiryReferenceNumber, FullName, MobileNumber, ProductInterestedIn, ConsentAccepted, EnquirySource, Status, ClosedReason, CreatedAt, UpdatedAt, NotificationAttempts)
                VALUES ('OLD-1', 'Existing Lead', '+919000000000', 1, 1, 2, 5, 3, '2026-12-01 10:00:00', '2026-12-02 10:00:00', 0);
                INSERT INTO EnquiryNotes (EnquiryId, Note, CreatedBy, CreatedAt) VALUES (1, 'A note', 'a@test.local', '2026-12-01 11:00:00');
                INSERT INTO EnquiryStatusHistory (EnquiryId, FromStatus, ToStatus, ClosedReason, ChangedBy, ChangedAt) VALUES (1, 0, 5, 3, 'a@test.local', '2026-12-02 10:00:00');
                """);

            await migrator.MigrateAsync();
            var lead = await db.ContactEnquiries.AsNoTracking().Include(e => e.Notes).Include(e => e.StatusHistory).SingleAsync();
            lead.FullName.Should().Be("Existing Lead");
            lead.ClosedReason.Should().Be(ClosedReason.ChoseAnotherProduct);
            lead.Notes.Should().ContainSingle(n => n.Note == "A note");
            lead.StatusHistory.Should().ContainSingle();

            await migrator.MigrateAsync("AddLeadTrackingAndEmailOutbox");
            (await db.Database.SqlQueryRaw<int>("SELECT COUNT(*) AS Value FROM ContactEnquiries e JOIN EnquiryNotes n ON n.EnquiryId = e.EnquiryId").SingleAsync())
                .Should().Be(1);
        }
        finally
        {
            File.Delete(path);
        }
    }
}
