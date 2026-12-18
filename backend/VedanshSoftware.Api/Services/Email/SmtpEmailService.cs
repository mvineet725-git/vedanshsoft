using Microsoft.Extensions.Options;
using MimeKit;
using VedanshSoftware.Api.Common;
using VedanshSoftware.Api.Models;

namespace VedanshSoftware.Api.Services.Email;

/// <summary>
/// Sends enquiry emails via SMTP (configured for Gmail by default). When no credentials
/// are configured (Email:Enabled=false or SmtpPassword empty), emails are logged instead
/// of sent so the app keeps working in development without fake "delivered" claims.
/// </summary>
public class SmtpEmailService : IEmailService
{
    private readonly EmailOptions _options;
    private readonly ILogger<SmtpEmailService> _logger;

    public SmtpEmailService(IOptions<EmailOptions> options, ILogger<SmtpEmailService> logger)
    {
        _options = options.Value;
        _logger = logger;
    }

    public Task SendEnquiryNotificationToOwnerAsync(ContactEnquiry enquiry, CancellationToken ct = default)
    {
        var subject = $"New Inquiry [{enquiry.EnquiryReferenceNumber}] - {enquiry.ProductInterestedIn.BrandName()}";
        var body = $"""
            A new inquiry has been submitted on the Vedansh Software Services website.

            Reference Number: {enquiry.EnquiryReferenceNumber}
            Name: {enquiry.FullName}
            Mobile: {enquiry.MobileNumber}
            Email: {enquiry.Email ?? "Not provided"}
            Organization: {enquiry.OrganizationName ?? "Not provided"}
            City: {enquiry.City ?? "Not provided"}
            Product: {enquiry.ProductInterestedIn.DisplayName()}
            Preferred Contact Method: {enquiry.PreferredContactMethod?.ToString() ?? "Not specified"}
            Message: {enquiry.Message ?? "(none)"}
            Submitted At (UTC): {enquiry.CreatedAt:u}
            Source: {enquiry.EnquirySource}
            """;

        return SendAsync(_options.OwnerNotificationAddress, subject, body, ct);
    }

    public Task SendEnquiryConfirmationToVisitorAsync(ContactEnquiry enquiry, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(enquiry.Email))
        {
            _logger.LogInformation("Skipping visitor confirmation email for {Reference}: no email address provided.", enquiry.EnquiryReferenceNumber);
            return Task.CompletedTask;
        }

        var product = enquiry.ProductInterestedIn;
        var subject = product.IsProduct()
            ? $"We received your {product.BrandName()} inquiry - Reference {enquiry.EnquiryReferenceNumber}"
            : $"We received your inquiry - Reference {enquiry.EnquiryReferenceNumber}";
        var thanks = product.IsProduct()
            ? $"Thank you for your interest in {product.BrandName()} by {ProductBranding.CompanyName}."
            : $"Thank you for your interest in {ProductBranding.CompanyName}.";
        var contactLines = new List<string>();
        if (!string.IsNullOrWhiteSpace(_options.ContactPhone)) contactLines.Add($"Phone: {_options.ContactPhone}");
        if (!string.IsNullOrWhiteSpace(_options.ContactEmail)) contactLines.Add($"Email: {_options.ContactEmail}");
        var contactBlock = contactLines.Count == 0
            ? string.Empty
            : "If you have any urgent questions, you can reach us at:\n" + string.Join("\n", contactLines) + "\n\n";
        var body = $"""
            Dear {enquiry.FullName},

            {thanks} We have received your inquiry
            regarding {product.DisplayName()} and our team will contact you shortly.

            Your inquiry reference number is: {enquiry.EnquiryReferenceNumber}

            {contactBlock}Regards,
            {ProductBranding.CompanyName}
            """;

        return SendAsync(enquiry.Email, subject, body, ct);
    }

    private async Task SendAsync(string toAddress, string subject, string body, CancellationToken ct)
    {
        if (!_options.Enabled || string.IsNullOrWhiteSpace(_options.SmtpPassword) || string.IsNullOrWhiteSpace(_options.SmtpUser)
            || string.IsNullOrWhiteSpace(toAddress))
        {
            _logger.LogWarning(
                "Email sending is not configured (Email:Enabled={Enabled}). Would have sent to {To}: {Subject}",
                _options.Enabled, toAddress, subject);
            return;
        }

        try
        {
            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(_options.FromName, _options.FromAddress));
            message.To.Add(MailboxAddress.Parse(toAddress));
            message.Subject = subject;
            message.Body = new TextPart("plain") { Text = body };

            using var client = new MailKit.Net.Smtp.SmtpClient();
            await client.ConnectAsync(_options.SmtpHost, _options.SmtpPort, MailKit.Security.SecureSocketOptions.StartTls, ct);
            await client.AuthenticateAsync(_options.SmtpUser, _options.SmtpPassword, ct);
            await client.SendAsync(message, ct);
            await client.DisconnectAsync(true, ct);

            _logger.LogInformation("Email sent to {To}: {Subject}", toAddress, subject);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send email to {To}: {Subject}", toAddress, subject);
        }
    }
}
