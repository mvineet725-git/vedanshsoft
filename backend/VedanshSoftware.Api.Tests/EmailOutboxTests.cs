using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using VedanshSoftware.Api.Data;
using VedanshSoftware.Api.Models;
using VedanshSoftware.Api.Services;
using VedanshSoftware.Api.Services.Email;
using Xunit;

namespace VedanshSoftware.Api.Tests;

/// <summary>Records emails instead of sending them, and can be told to fail.</summary>
public class FakeEmailService : IEmailService
{
    public List<string> Sent { get; } = new();
    public int FailuresToCause { get; set; }

    public Task SendEnquiryNotificationToOwnerAsync(ContactEnquiry enquiry, CancellationToken ct = default) =>
        Record($"owner:{enquiry.EnquiryReferenceNumber}");

    public Task SendEnquiryConfirmationToVisitorAsync(ContactEnquiry enquiry, CancellationToken ct = default) =>
        Record($"visitor:{enquiry.EnquiryReferenceNumber}");

    private Task Record(string entry)
    {
        lock (Sent)
        {
            if (FailuresToCause > 0)
            {
                FailuresToCause--;
                throw new InvalidOperationException("SMTP unavailable (test)");
            }
            Sent.Add(entry);
        }
        return Task.CompletedTask;
    }
}

/// <summary>The app with a fake mail service and the background loop off, so tests drive each pass.</summary>
public class OutboxFactory : BehindProxyFactory
{
    public FakeEmailService Email { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("Notifications:BackgroundSending", "false");
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IEmailService>();
            services.AddSingleton<IEmailService>(Email);
        });
    }
}

/// <summary>Roadmap R-30: emails go out in the background, are retried, and are never sent twice.</summary>
public class EmailOutboxTests : IClassFixture<OutboxFactory>
{
    private readonly OutboxFactory _factory;

    public EmailOutboxTests(OutboxFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Submission_succeeds_even_when_the_mail_server_is_down()
    {
        _factory.Email.FailuresToCause = 100;
        try
        {
            var response = await _factory.CreateClientWithNewVisitorPerRequest().PostAsJsonAsync("/api/enquiries",
                TestHelpers.ValidEnquiryPayload("1") with { MobileNumber = "9600000001" });
            response.EnsureSuccessStatusCode();
        }
        finally
        {
            _factory.Email.FailuresToCause = 0;
            await ClearAllAsync();
        }
    }

    [Fact]
    public async Task A_failed_email_is_retried_after_a_delay_and_each_email_is_sent_once()
    {
        var reference = await SubmitAsync("9600000002", withEmail: true);
        var worker = _factory.Services.GetRequiredService<EnquiryNotificationWorker>();

        _factory.Email.FailuresToCause = 1;
        await worker.SendPendingAsync(CancellationToken.None);
        (await LoadAsync(reference)).NotificationAttempts.Should().Be(1);
        _factory.Email.Sent.Should().NotContain($"owner:{reference}");

        await worker.SendPendingAsync(CancellationToken.None);
        _factory.Email.Sent.Should().NotContain($"owner:{reference}", "the retry waits a minute after a failure");

        await MoveNextAttemptBackAsync(reference, TimeSpan.FromMinutes(2));
        await worker.SendPendingAsync(CancellationToken.None);
        await worker.SendPendingAsync(CancellationToken.None);

        _factory.Email.Sent.Count(s => s == $"owner:{reference}").Should().Be(1);
        _factory.Email.Sent.Count(s => s == $"visitor:{reference}").Should().Be(1);
        var enquiry = await LoadAsync(reference);
        enquiry.OwnerNotifiedAt.Should().NotBeNull();
        enquiry.VisitorConfirmedAt.Should().NotBeNull();
        await ClearAllAsync();
    }

    [Fact]
    public async Task Only_the_owner_is_emailed_when_the_visitor_gave_no_email()
    {
        var reference = await SubmitAsync("9600000003", withEmail: false);
        var worker = _factory.Services.GetRequiredService<EnquiryNotificationWorker>();

        await worker.SendPendingAsync(CancellationToken.None);
        await worker.SendPendingAsync(CancellationToken.None);

        _factory.Email.Sent.Should().Contain($"owner:{reference}");
        _factory.Email.Sent.Should().NotContain($"visitor:{reference}");
        _factory.Email.Sent.Count(s => s.EndsWith(reference)).Should().Be(1);
        await ClearAllAsync();
    }

    [Fact]
    public async Task Old_enquiries_and_ones_that_failed_too_often_are_left_alone()
    {
        var old = await SubmitAsync("9600000004", withEmail: true);
        var failing = await SubmitAsync("9600000005", withEmail: true);
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var oldEnquiry = await db.ContactEnquiries.SingleAsync(e => e.EnquiryReferenceNumber == old);
            oldEnquiry.CreatedAt = DateTime.UtcNow.AddDays(-3);
            var failingEnquiry = await db.ContactEnquiries.SingleAsync(e => e.EnquiryReferenceNumber == failing);
            failingEnquiry.NotificationAttempts = 5;
            await db.SaveChangesAsync();
        }

        await _factory.Services.GetRequiredService<EnquiryNotificationWorker>().SendPendingAsync(CancellationToken.None);

        _factory.Email.Sent.Should().NotContain(s => s.EndsWith(old) || s.EndsWith(failing));
        await ClearAllAsync();
    }

    private async Task<string> SubmitAsync(string mobile, bool withEmail)
    {
        var payload = TestHelpers.ValidEnquiryPayload("0") with { MobileNumber = mobile, Email = withEmail ? "visitor@test.local" : null };
        var response = await _factory.CreateClientWithNewVisitorPerRequest().PostAsJsonAsync("/api/enquiries", payload);
        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
        return body.GetProperty("enquiryReferenceNumber").GetString()!;
    }

    private async Task<ContactEnquiry> LoadAsync(string reference)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await db.ContactEnquiries.AsNoTracking().SingleAsync(e => e.EnquiryReferenceNumber == reference);
    }

    private async Task MoveNextAttemptBackAsync(string reference, TimeSpan by)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var enquiry = await db.ContactEnquiries.SingleAsync(e => e.EnquiryReferenceNumber == reference);
        enquiry.NextNotificationAttemptAt = enquiry.NextNotificationAttemptAt!.Value - by;
        await db.SaveChangesAsync();
    }

    /// <summary>Tests in this class share one database: mark everything sent so they don't see each other's work.</summary>
    private async Task ClearAllAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.ContactEnquiries.ExecuteUpdateAsync(s => s
            .SetProperty(e => e.OwnerNotifiedAt, DateTime.UtcNow)
            .SetProperty(e => e.VisitorConfirmedAt, DateTime.UtcNow));
        lock (_factory.Email.Sent)
        {
            _factory.Email.Sent.Clear();
        }
    }
}
