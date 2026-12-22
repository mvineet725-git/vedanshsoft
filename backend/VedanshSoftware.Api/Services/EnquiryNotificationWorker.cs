using System.Threading.Channels;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using VedanshSoftware.Api.Data;
using VedanshSoftware.Api.Services.Email;

namespace VedanshSoftware.Api.Services;

public class NotificationOptions
{
    public const string SectionName = "Notifications";

    /// <summary>How often the worker looks for unsent emails when nothing wakes it sooner.</summary>
    public int PollSeconds { get; set; } = 60;

    /// <summary>Give up on an enquiry's emails after this many failed attempts.</summary>
    public int MaxAttempts { get; set; } = 5;

    /// <summary>Never send emails for enquiries older than this (e.g. after a long outage).</summary>
    public int MaxAgeHours { get; set; } = 48;

    /// <summary>Set false to stop the background loop (tests, or maintenance); nothing is lost,
    /// unsent emails go out when it is switched back on.</summary>
    public bool BackgroundSending { get; set; } = true;
}

/// <summary>
/// Wakes the notification worker as soon as an enquiry is saved, so emails normally go out
/// within seconds; the worker's poll covers anything missed (e.g. after a restart).
/// </summary>
public class EnquiryNotificationSignal
{
    private readonly Channel<bool> _channel = Channel.CreateBounded<bool>(
        new BoundedChannelOptions(1) { FullMode = BoundedChannelFullMode.DropWrite });

    public void Notify() => _channel.Writer.TryWrite(true);

    public async Task WaitAsync(TimeSpan timeout, CancellationToken ct)
    {
        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeoutCts.CancelAfter(timeout);
        try
        {
            await _channel.Reader.ReadAsync(timeoutCts.Token);
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            // Poll interval elapsed.
        }
    }
}

/// <summary>
/// Email outbox for enquiries (roadmap R-30). The enquiry is saved first and the visitor gets
/// their reference number at once; this worker then sends the owner notification and the
/// visitor confirmation, retrying failures with a growing delay (1, 4, 9, 16 minutes) and
/// recording each sent email on the enquiry, so a restart never loses or repeats one.
/// Run a single instance of the API: two instances could each send the same email.
/// </summary>
public class EnquiryNotificationWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly EnquiryNotificationSignal _signal;
    private readonly NotificationOptions _options;
    private readonly EmailOptions _emailOptions;
    private readonly ILogger<EnquiryNotificationWorker> _logger;

    public EnquiryNotificationWorker(
        IServiceScopeFactory scopeFactory,
        EnquiryNotificationSignal signal,
        IOptions<NotificationOptions> options,
        IOptions<EmailOptions> emailOptions,
        ILogger<EnquiryNotificationWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _signal = signal;
        _options = options.Value;
        _emailOptions = emailOptions.Value;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!_options.BackgroundSending)
        {
            _logger.LogWarning("Background sending of enquiry emails is switched off (Notifications:BackgroundSending=false).");
            return;
        }

        if (!_emailOptions.IsConfigured)
        {
            _logger.LogError(
                "Email is not configured, so nobody is told about new enquiries. They are saved and shown as not notified; " +
                "set the Email settings and restart to send the ones from the last {Hours} hours.", _options.MaxAgeHours);
            return;
        }

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await SendPendingAsync(stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "Enquiry notification pass failed; will retry.");
            }

            await _signal.WaitAsync(TimeSpan.FromSeconds(Math.Max(1, _options.PollSeconds)), stoppingToken);
        }
    }

    /// <summary>Sends every email that is due. Public so tests can run one pass directly.</summary>
    public async Task SendPendingAsync(CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var email = scope.ServiceProvider.GetRequiredService<IEmailService>();

        var now = DateTime.UtcNow;
        var oldest = now.AddHours(-_options.MaxAgeHours);
        // Enquiries waiting for a retry are left out here, so they never hold up newer ones.
        var due = await db.ContactEnquiries
            .AsNoTracking()
            .Where(e => (e.OwnerNotifiedAt == null || (e.Email != null && e.VisitorConfirmedAt == null))
                && e.AnonymisedAt == null
                && e.NotificationAttempts < _options.MaxAttempts
                && (e.NextNotificationAttemptAt == null || e.NextNotificationAttemptAt <= now)
                && e.CreatedAt >= oldest)
            .OrderBy(e => e.CreatedAt)
            .Take(20)
            .ToListAsync(ct);

        foreach (var enquiry in due)
        {
            enquiry.LastNotificationAttemptAt = now;
            enquiry.NextNotificationAttemptAt = null;
            try
            {
                if (enquiry.OwnerNotifiedAt is null)
                {
                    await email.SendEnquiryNotificationToOwnerAsync(enquiry, ct);
                    enquiry.OwnerNotifiedAt = DateTime.UtcNow;
                }

                if (enquiry.Email is not null && enquiry.VisitorConfirmedAt is null)
                {
                    await email.SendEnquiryConfirmationToVisitorAsync(enquiry, ct);
                    enquiry.VisitorConfirmedAt = DateTime.UtcNow;
                }
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                // Wait attempts² minutes before the next try.
                enquiry.NotificationAttempts++;
                enquiry.NextNotificationAttemptAt = now.AddMinutes(enquiry.NotificationAttempts * enquiry.NotificationAttempts);
                if (enquiry.NotificationAttempts >= _options.MaxAttempts)
                {
                    _logger.LogCritical(ex,
                        "Giving up on emails for enquiry {Reference} after {Attempts} attempts. Contact the visitor manually.",
                        enquiry.EnquiryReferenceNumber, enquiry.NotificationAttempts);
                }
                else
                {
                    _logger.LogError(ex, "Email for enquiry {Reference} failed (attempt {Attempts}); will retry.",
                        enquiry.EnquiryReferenceNumber, enquiry.NotificationAttempts);
                }
            }
            finally
            {
                // Writes only these columns, so an admin's change made meanwhile is never undone, and
                // is not cancelled by a shutdown, so an email that went out is never sent again.
                await db.ContactEnquiries.Where(e => e.EnquiryId == enquiry.EnquiryId).ExecuteUpdateAsync(set => set
                    .SetProperty(e => e.OwnerNotifiedAt, enquiry.OwnerNotifiedAt)
                    .SetProperty(e => e.VisitorConfirmedAt, enquiry.VisitorConfirmedAt)
                    .SetProperty(e => e.NotificationAttempts, enquiry.NotificationAttempts)
                    .SetProperty(e => e.LastNotificationAttemptAt, enquiry.LastNotificationAttemptAt)
                    .SetProperty(e => e.NextNotificationAttemptAt, enquiry.NextNotificationAttemptAt), CancellationToken.None);
            }
        }
    }
}
