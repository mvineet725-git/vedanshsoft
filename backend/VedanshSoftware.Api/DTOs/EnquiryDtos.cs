using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using VedanshSoftware.Api.Common;
using VedanshSoftware.Api.Models;

namespace VedanshSoftware.Api.DTOs;

public class CreateEnquiryRequest
{
    [Required(ErrorMessage = "Full name is required.")]
    [MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Mobile number is required.")]
    [MaxLength(40)] // as typed; it is stored without spaces and hyphens
    [PhoneValidation]
    public string MobileNumber { get; set; } = string.Empty;

    [EmailAddress(ErrorMessage = "Enter a valid email address.")]
    [MaxLength(254)]
    public string? Email { get; set; }

    [MaxLength(150)]
    public string? OrganizationName { get; set; }

    [MaxLength(80)]
    public string? OrganizationType { get; set; }

    [MaxLength(100)]
    public string? City { get; set; }

    [Required(ErrorMessage = "Please select the product you are interested in.")]
    [EnumDataType(typeof(ProductInterest), ErrorMessage = "Please select a valid product.")]
    public ProductInterest? ProductInterestedIn { get; set; }

    [EnumDataType(typeof(PreferredContactMethod), ErrorMessage = "Please select a valid contact method.")]
    public PreferredContactMethod? PreferredContactMethod { get; set; }

    [MaxLength(2000)]
    public string? Message { get; set; }

    [Required(ErrorMessage = "You must accept the privacy policy to continue.")]
    [Range(typeof(bool), "true", "true", ErrorMessage = "You must accept the privacy policy to continue.")]
    public bool ConsentAccepted { get; set; }

    [EnumDataType(typeof(EnquirySource), ErrorMessage = "Unknown inquiry source.")]
    public EnquirySource EnquirySource { get; set; } = EnquirySource.Website;

    // Campaign the visitor came from (utm_* parameters), when known.
    [MaxLength(100)]
    public string? UtmSource { get; set; }

    [MaxLength(100)]
    public string? UtmMedium { get; set; }

    [MaxLength(100)]
    public string? UtmCampaign { get; set; }

    /// <summary>Date of the privacy policy the visitor agreed to.</summary>
    [MaxLength(20)]
    public string? PrivacyPolicyVersion { get; set; }

    /// <summary>One random value per filled-in form; repeating it returns the first submission.</summary>
    public Guid? SubmissionKey { get; set; }

    /// <summary>Honeypot field. Must stay empty; bots that fill it are silently dropped.</summary>
    public string? WebsiteUrl { get; set; }
}

public class EnquiryConfirmationResponse
{
    public string EnquiryReferenceNumber { get; set; } = string.Empty;
    public DateTime SubmittedAt { get; set; }
    /// <summary>The name just submitted. Never the stored name, so a reference reveals nobody.</summary>
    public string? FullName { get; set; }
    public ProductInterest ProductInterestedIn { get; set; }
}

public class EnquiryListItemResponse
{
    public int EnquiryId { get; set; }
    public string EnquiryReferenceNumber { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? OrganizationName { get; set; }
    public string? City { get; set; }
    public ProductInterest ProductInterestedIn { get; set; }
    public EnquirySource EnquirySource { get; set; }
    public EnquiryStatus Status { get; set; }
    public DateTime? NextFollowUpDate { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class EnquiryDetailResponse : EnquiryListItemResponse
{
    public string? OrganizationType { get; set; }
    public PreferredContactMethod? PreferredContactMethod { get; set; }
    public string? Message { get; set; }
    public string? AssignedTo { get; set; }
    public ClosedReason? ClosedReason { get; set; }
    public string? UtmSource { get; set; }
    public string? UtmMedium { get; set; }
    public string? UtmCampaign { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? AnonymisedAt { get; set; }
    /// <summary>Send it back with a change; a change based on an older version is refused.</summary>
    public int Version { get; set; }
    public List<EnquiryNoteResponse> Notes { get; set; } = new();
    public List<EnquiryStatusHistoryResponse> StatusHistory { get; set; } = new();
}

public class EnquiryStatusHistoryResponse
{
    public EnquiryStatus FromStatus { get; set; }
    public EnquiryStatus ToStatus { get; set; }
    public ClosedReason? ClosedReason { get; set; }
    public string ChangedBy { get; set; } = string.Empty;
    public DateTime ChangedAt { get; set; }
}

public class EnquiryNoteResponse
{
    public int EnquiryNoteId { get; set; }
    public string Note { get; set; } = string.Empty;
    public string CreatedBy { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class UpdateEnquiryStatusRequest
{
    [Required]
    [EnumDataType(typeof(EnquiryStatus), ErrorMessage = "Unknown status.")]
    public EnquiryStatus? Status { get; set; }

    /// <summary>Why the lead was closed. Used only when Status is Closed.</summary>
    [EnumDataType(typeof(ClosedReason), ErrorMessage = "Unknown closing reason.")]
    public ClosedReason? ClosedReason { get; set; }

    /// <summary>The version the change is based on. Leave out to change it whatever happened since.</summary>
    public int? Version { get; set; }
}

public class UpdateFollowUpRequest
{
    /// <summary>The date to follow up (India), or null to clear it.</summary>
    [JsonRequired]
    public DateOnly? NextFollowUpDate { get; set; }

    /// <inheritdoc cref="UpdateEnquiryStatusRequest.Version"/>
    public int? Version { get; set; }
}

public class AddEnquiryNoteRequest
{
    [Required(ErrorMessage = "Note text is required.")]
    [MaxLength(2000)]
    public string Note { get; set; } = string.Empty;
}

public class PagedResult<T>
{
    public List<T> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => PageSize == 0 ? 0 : (int)Math.Ceiling(TotalCount / (double)PageSize);
}

public class EnquiryDashboardSummary
{
    public int TotalEnquiries { get; set; }
    public int NewEnquiries { get; set; }
    public int FollowUpsDueToday { get; set; }
    public int OverdueFollowUps { get; set; }
    public Dictionary<string, int> EnquiriesByProduct { get; set; } = new();
    public Dictionary<string, int> EnquiriesByStatus { get; set; } = new();
    public Dictionary<string, int> EnquiriesBySource { get; set; } = new();
    public List<EnquiryListItemResponse> RecentEnquiries { get; set; } = new();
}
