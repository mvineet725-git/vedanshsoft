using System.Text.RegularExpressions;

namespace VedanshSoftware.Api.Common;

/// <summary>
/// Stores mobile numbers in one format so "+91 98765 43210", "919876543210" and "9876543210"
/// are recognised as the same person (duplicate detection, search). Indian numbers become
/// +91XXXXXXXXXX; other numbers keep their country code as +digits.
/// </summary>
public static partial class PhoneNumber
{
    [GeneratedRegex(@"^(?:\+?91)?([6-9]\d{9})$")]
    private static partial Regex IndianMobile();

    [GeneratedRegex(@"^\+[1-9]\d{7,14}$")]
    private static partial Regex InternationalMobile();

    [GeneratedRegex(@"[\s().\-\u2010-\u2015\u200e\u200f\u202a-\u202e]")]
    private static partial Regex Separators();

    [GeneratedRegex(@"^0(?=[6-9]\d{9}$)")]
    private static partial Regex LeadingZero();

    /// <summary>
    /// The number without separators or a leading 0. Same rules as cleanMobile in the website's
    /// src/lib/validation.ts and api/inquiry.js.
    /// </summary>
    private static string Clean(string raw) =>
        LeadingZero().Replace(Separators().Replace(raw, string.Empty), string.Empty);

    public static bool IsValid(string raw)
    {
        var cleaned = Clean(raw);
        return IndianMobile().IsMatch(cleaned) || InternationalMobile().IsMatch(cleaned);
    }

    public static string Normalize(string raw)
    {
        var cleaned = Clean(raw);
        var indian = IndianMobile().Match(cleaned);
        return indian.Success ? "+91" + indian.Groups[1].Value : cleaned;
    }
}
