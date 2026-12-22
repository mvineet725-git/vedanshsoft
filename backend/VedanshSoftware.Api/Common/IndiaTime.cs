namespace VedanshSoftware.Api.Common;

/// <summary>
/// The business works in India time (UTC+5:30, no daylight saving). Follow-up dates are calendar
/// dates there, saved as midnight, so "today" must be India's date and not the server's.
/// </summary>
public static class IndiaTime
{
    private static readonly TimeSpan Offset = new(5, 30, 0);

    /// <summary>The calendar date in India at the given UTC time.</summary>
    public static DateTime DateAt(DateTime utc) => DateTime.SpecifyKind((utc + Offset).Date, DateTimeKind.Utc);
}
