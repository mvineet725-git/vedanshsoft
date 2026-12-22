using System.ComponentModel.DataAnnotations;

namespace VedanshSoftware.Api.Models;

public enum ProductInterest
{
    SocietyManagementSoftware = 0,
    EducationManagementSoftware = 1,
    CustomSoftwareDevelopment = 2,
    OtherEnquiry = 3
}

public enum PreferredContactMethod
{
    Phone = 0,
    Email = 1,
    WhatsApp = 2
}

public enum EnquiryStatus
{
    New = 0,
    Contacted = 1,
    DemoScheduled = 2,
    FollowUpRequired = 3,
    Converted = 4,
    Closed = 5,
    Qualified = 6,
    Proposal = 7,
    DemoCompleted = 8
}

/// <summary>Why a lead was closed. Stored with the Closed status.</summary>
public enum ClosedReason
{
    NotInterested = 0,
    Price = 1,
    Timing = 2,
    ChoseAnotherProduct = 3,
    NoResponse = 4,
    Other = 5
}

public enum EnquirySource
{
    Website = 0,
    ContactPage = 1,
    SocietyPage = 2,
    EducationPage = 3,
    HomePage = 4,
    Other = 5
}

public class ContactEnquiry
{
    public int EnquiryId { get; set; }

    // Format: VSS-yyyyMMdd-XXXXXXXXX (4 + 8 + 1 + 9 = 22 chars); 30 leaves headroom
    // for a longer suffix later without another migration.
    [MaxLength(30)]
    public string EnquiryReferenceNumber { get; set; } = string.Empty;

    [MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(20)]
    public string MobileNumber { get; set; } = string.Empty;

    [MaxLength(254)]
    public string? Email { get; set; }

    [MaxLength(150)]
    public string? OrganizationName { get; set; }

    [MaxLength(80)]
    public string? OrganizationType { get; set; }

    [MaxLength(100)]
    public string? City { get; set; }

    public ProductInterest ProductInterestedIn { get; set; }

    public PreferredContactMethod? PreferredContactMethod { get; set; }

    [MaxLength(2000)]
    public string? Message { get; set; }

    public bool ConsentAccepted { get; set; }

    /// <summary>When consent was given, and to which version (date) of the privacy policy.</summary>
    public DateTime? ConsentAcceptedAt { get; set; }

    [MaxLength(20)]
    public string? PrivacyPolicyVersion { get; set; }

    /// <summary>
    /// Made by the form once per filled-in form, so a double click or a repeated request is
    /// saved only once (unique index). Empty for callers that do not send one.
    /// </summary>
    public Guid? SubmissionKey { get; set; }

    public EnquirySource EnquirySource { get; set; }

    public EnquiryStatus Status { get; set; } = EnquiryStatus.New;

    /// <summary>Set when Status is Closed; cleared when the lead is reopened.</summary>
    public ClosedReason? ClosedReason { get; set; }

    // Campaign the visitor came from (utm_* parameters), when known.
    [MaxLength(100)]
    public string? UtmSource { get; set; }

    [MaxLength(100)]
    public string? UtmMedium { get; set; }

    [MaxLength(100)]
    public string? UtmCampaign { get; set; }

    [MaxLength(450)]
    public string? AssignedTo { get; set; }

    public DateTime? NextFollowUpDate { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Goes up with every change by an admin, so two people cannot overwrite each other.</summary>
    [ConcurrencyCheck]
    public int Version { get; set; }

    /// <summary>When the personal details were removed. The rest is kept for statistics.</summary>
    public DateTime? AnonymisedAt { get; set; }

    // Email outbox: EnquiryNotificationWorker sends the owner notification and the visitor
    // confirmation in the background and records here when each one went out.
    public DateTime? OwnerNotifiedAt { get; set; }
    public DateTime? VisitorConfirmedAt { get; set; }
    public int NotificationAttempts { get; set; }
    public DateTime? LastNotificationAttemptAt { get; set; }
    /// <summary>After a failure, when to try again.</summary>
    public DateTime? NextNotificationAttemptAt { get; set; }

    public List<EnquiryNote> Notes { get; set; } = new();
    public List<EnquiryStatusHistory> StatusHistory { get; set; } = new();
}

/// <summary>One status change on an enquiry: who changed it, when, and from what.</summary>
public class EnquiryStatusHistory
{
    public int EnquiryStatusHistoryId { get; set; }

    public int EnquiryId { get; set; }
    public ContactEnquiry? Enquiry { get; set; }

    public EnquiryStatus FromStatus { get; set; }
    public EnquiryStatus ToStatus { get; set; }
    public ClosedReason? ClosedReason { get; set; }

    [MaxLength(450)]
    public string ChangedBy { get; set; } = string.Empty;

    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;
}

public class EnquiryNote
{
    public int EnquiryNoteId { get; set; }

    public int EnquiryId { get; set; }
    public ContactEnquiry? Enquiry { get; set; }

    [MaxLength(2000)]
    public string Note { get; set; } = string.Empty;

    [MaxLength(450)]
    public string CreatedBy { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
