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

    public static string Normalize(string raw)
    {
        var trimmed = raw.Trim();
        var digits = new string(trimmed.Where(char.IsDigit).ToArray());
        var hasPlus = trimmed.StartsWith('+');

        var indian = IndianMobile().Match((hasPlus ? "+" : string.Empty) + digits);
        if (indian.Success)
        {
            return "+91" + indian.Groups[1].Value;
        }

        return hasPlus ? "+" + digits : digits;
    }
}
