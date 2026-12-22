using Microsoft.Extensions.Options;

namespace VedanshSoftware.Api.Services;

public class RetentionOptions
{
    public const string SectionName = "Retention";

    /// <summary>
    /// Remove the personal details of Closed enquiries this many months after their last change.
    /// 0 (the default) switches it off: the owner must choose the period first.
    /// </summary>
    public int AnonymiseClosedAfterMonths { get; set; }
}

/// <summary>Once a day, removes the personal details of enquiries closed longer ago than the chosen period.</summary>
public class RetentionWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly RetentionOptions _options;
    private readonly ILogger<RetentionWorker> _logger;

    public RetentionWorker(IServiceScopeFactory scopeFactory, IOptions<RetentionOptions> options, ILogger<RetentionWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _options = options.Value;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (_options.AnonymiseClosedAfterMonths <= 0)
        {
            _logger.LogInformation("Automatic removal of old enquiry details is off (Retention:AnonymiseClosedAfterMonths=0).");
            return;
        }

        using var timer = new PeriodicTimer(TimeSpan.FromDays(1));
        do
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var count = await scope.ServiceProvider.GetRequiredService<EnquiryService>()
                    .AnonymiseClosedBeforeAsync(DateTime.UtcNow.AddMonths(-_options.AnonymiseClosedAfterMonths), stoppingToken);
                _logger.LogInformation("Removed the personal details of {Count} old closed enquiries.", count);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "Removing old enquiry details failed; will retry tomorrow.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
