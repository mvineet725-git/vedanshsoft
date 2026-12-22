using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using VedanshSoftware.Api.Data;
using VedanshSoftware.Api.Services;

namespace VedanshSoftware.Api.Tests;

/// <summary>
/// One enquiry from the public form to the removal of its details. Runs on SQLite everywhere and
/// on a real SQL Server in CI, so both sets of migrations and queries are proven.
/// </summary>
public static class LeadJourney
{
    public static async Task RunAsync(OutboxFactory factory)
    {
        var visitor = factory.CreateClientWithNewVisitorPerRequest();
        var admin = await TestHelpers.SignInAsync(factory);

        // The same form arriving several times at once is saved once.
        var payload = TestHelpers.ValidEnquiryPayload("1") with
        {
            MobileNumber = "+91 98765-43210",
            SubmissionKey = Guid.NewGuid(),
            PrivacyPolicyVersion = "2026-12-18"
        };
        var responses = await Task.WhenAll(Enumerable.Range(0, 6).Select(_ => visitor.PostAsJsonAsync("/api/enquiries", payload)));
        responses.Should().OnlyContain(r => r.StatusCode == HttpStatusCode.OK);
        var references = await Task.WhenAll(responses.Select(async r =>
            (await r.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("enquiryReferenceNumber").GetString()));
        references.Distinct().Should().ContainSingle();

        var item = (await admin.GetFromJsonAsync<JsonElement>($"/api/enquiries?search={references[0]}"))
            .GetProperty("items").EnumerateArray().Single();
        item.GetProperty("mobileNumber").GetString().Should().Be("+919876543210");
        var url = $"/api/enquiries/{item.GetProperty("enquiryId").GetInt32()}";

        // Emails go out once.
        var worker = factory.Services.GetRequiredService<EnquiryNotificationWorker>();
        await worker.SendPendingAsync(CancellationToken.None);
        await worker.SendPendingAsync(CancellationToken.None);
        factory.Email.Sent.Should().BeEquivalentTo($"owner:{references[0]}", $"visitor:{references[0]}");

        // The follow-up date can be set and cleared; a change based on an old copy is refused.
        var version = (await admin.GetFromJsonAsync<JsonElement>(url)).GetProperty("version").GetInt32();
        var set = await admin.PutAsJsonAsync($"{url}/follow-up", new { nextFollowUpDate = "2027-01-15", version });
        (await set.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("nextFollowUpDate").GetString()
            .Should().Be("2027-01-15T00:00:00Z");
        (await admin.PutAsJsonAsync($"{url}/follow-up", new { nextFollowUpDate = "2027-02-20", version }))
            .StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await admin.PatchAsJsonAsync($"{url}/status", new { status = 5, closedReason = 1, version }))
            .StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await admin.PutAsJsonAsync($"{url}/follow-up", new { })).StatusCode
            .Should().Be(HttpStatusCode.BadRequest, "leaving the date out must not clear it by accident");
        var cleared = await admin.PutAsJsonAsync($"{url}/follow-up", new { nextFollowUpDate = (string?)null });
        (await cleared.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("nextFollowUpDate").ValueKind
            .Should().Be(JsonValueKind.Null);

        (await admin.PostAsJsonAsync($"{url}/notes", new { note = "Spoke to Test Visitor." })).EnsureSuccessStatusCode();
        (await admin.PatchAsJsonAsync($"{url}/status", new { status = 5, closedReason = 1 })).EnsureSuccessStatusCode();
        (await admin.GetAsync("/api/admin/dashboard-summary")).EnsureSuccessStatusCode();
        (await admin.GetFromJsonAsync<JsonElement>("/api/admin/users")).EnumerateArray()
            .Select(u => u.GetProperty("roles")[0].GetString()).Should().BeEquivalentTo("Admin", "Staff");

        // The database itself refuses unknown values.
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var badStatus = () => db.ContactEnquiries.ExecuteUpdateAsync(s => s.SetProperty(e => e.Status, (Models.EnquiryStatus)99));
        await badStatus.Should().ThrowAsync<System.Data.Common.DbException>();

        // Removing the details leaves nothing that identifies the person.
        (await admin.PostAsync($"{url}/anonymise", null)).EnsureSuccessStatusCode();
        var saved = await db.ContactEnquiries.AsNoTracking().Include(e => e.Notes).SingleAsync();
        saved.Notes.Should().BeEmpty();
        saved.ConsentAcceptedAt.Should().NotBeNull();
        saved.PrivacyPolicyVersion.Should().Be("2026-12-18");
        JsonSerializer.Serialize(new { saved.FullName, saved.MobileNumber, saved.Email, saved.OrganizationName, saved.City, saved.Message })
            .Should().Be("""{"FullName":"Details removed","MobileNumber":"","Email":null,"OrganizationName":null,"City":null,"Message":null}""");
        (await admin.PostAsJsonAsync($"{url}/notes", new { note = "x" })).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }
}

public class SqliteLeadJourneyTests
{
    [Fact]
    public async Task An_enquiry_works_from_the_form_to_the_removal_of_its_details()
    {
        using var factory = new OutboxFactory();
        await LeadJourney.RunAsync(factory);
    }
}

/// <summary>
/// Needs an empty, throwaway database: set TEST_SQLSERVER to its connection string (CI does).
/// Skipped without it. Never point it at a database that holds real data.
/// </summary>
public class SqlServerLeadJourneyTests
{
    [SqlServerFact]
    public async Task An_enquiry_works_on_sql_server_too()
    {
        using var factory = new SqlServerFactory();
        await LeadJourney.RunAsync(factory);
    }

    private sealed class SqlServerFactory : OutboxFactory
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.UseSetting("DatabaseProvider", "SqlServer");
            builder.UseSetting("ConnectionStrings:SqlServer", SqlServerFactAttribute.Connection!);
        }
    }

    private sealed class SqlServerFactAttribute : FactAttribute
    {
        public static readonly string? Connection = Environment.GetEnvironmentVariable("TEST_SQLSERVER");

        public SqlServerFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(Connection)) Skip = "TEST_SQLSERVER is not set.";
        }
    }
}
