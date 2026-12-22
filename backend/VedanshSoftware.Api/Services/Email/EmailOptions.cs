using VedanshSoftware.Api.Common;

namespace VedanshSoftware.Api.Services.Email;

public class EmailOptions
{
    public const string SectionName = "Email";

    public bool Enabled { get; set; }

    /// <summary>Whether everything needed to send email is set.</summary>
    public bool IsConfigured =>
        Enabled
        && !string.IsNullOrWhiteSpace(SmtpHost)
        && !string.IsNullOrWhiteSpace(SmtpUser)
        && !string.IsNullOrWhiteSpace(SmtpPassword)
        && !string.IsNullOrWhiteSpace(FromAddress)
        && !string.IsNullOrWhiteSpace(OwnerNotificationAddress);

    public string SmtpHost { get; set; } = "smtp.gmail.com";
    public int SmtpPort { get; set; } = 587;
    public string SmtpUser { get; set; } = string.Empty;
    public string SmtpPassword { get; set; } = string.Empty;
    public string FromAddress { get; set; } = string.Empty;
    public string FromName { get; set; } = ProductBranding.CompanyName;
    /// <summary>Where new-inquiry notifications go. Set in configuration (Email:OwnerNotificationAddress).</summary>
    public string OwnerNotificationAddress { get; set; } = string.Empty;
    /// <summary>Phone and email shown to visitors in the confirmation email; a blank value is left out.</summary>
    public string ContactPhone { get; set; } = string.Empty;
    public string ContactEmail { get; set; } = string.Empty;
}
