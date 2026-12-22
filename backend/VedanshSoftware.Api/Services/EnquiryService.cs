using Microsoft.EntityFrameworkCore;
using VedanshSoftware.Api.Common;
using VedanshSoftware.Api.Data;
using VedanshSoftware.Api.DTOs;
using VedanshSoftware.Api.Models;

namespace VedanshSoftware.Api.Services;

public class EnquiryService
{
    private readonly AppDbContext _db;
    private readonly EnquiryNotificationSignal _notificationSignal;

    public EnquiryService(AppDbContext db, EnquiryNotificationSignal notificationSignal)
    {
        _db = db;
        _notificationSignal = notificationSignal;
    }

    /// <summary>
    /// Returns the enquiry this request already created, so a double click or a retried request
    /// is saved once. The website sends a submission key; without one, the same mobile number and
    /// product within 2 minutes count as a repeat.
    /// </summary>
    public async Task<ContactEnquiry?> FindDuplicateAsync(CreateEnquiryRequest request, CancellationToken ct = default)
    {
        if (request.SubmissionKey is { } key)
        {
            return await FindBySubmissionKeyAsync(key, ct);
        }

        var product = request.ProductInterestedIn!.Value;
        var cutoff = DateTime.UtcNow.AddMinutes(-2);
        var normalized = PhoneNumber.Normalize(request.MobileNumber);
        return await _db.ContactEnquiries
            .Where(e => e.MobileNumber == normalized && e.ProductInterestedIn == product && e.CreatedAt >= cutoff)
            .OrderByDescending(e => e.CreatedAt)
            .FirstOrDefaultAsync(ct);
    }

    private Task<ContactEnquiry?> FindBySubmissionKeyAsync(Guid key, CancellationToken ct) =>
        _db.ContactEnquiries.AsNoTracking().FirstOrDefaultAsync(e => e.SubmissionKey == key, ct);

    public async Task<ContactEnquiry> CreateAsync(CreateEnquiryRequest request, CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var enquiry = new ContactEnquiry
        {
            EnquiryReferenceNumber = await GenerateUniqueReferenceAsync(ct),
            FullName = request.FullName.Trim(),
            MobileNumber = PhoneNumber.Normalize(request.MobileNumber),
            Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim(),
            OrganizationName = string.IsNullOrWhiteSpace(request.OrganizationName) ? null : request.OrganizationName.Trim(),
            OrganizationType = string.IsNullOrWhiteSpace(request.OrganizationType) ? null : request.OrganizationType.Trim(),
            City = string.IsNullOrWhiteSpace(request.City) ? null : request.City.Trim(),
            ProductInterestedIn = request.ProductInterestedIn!.Value,
            PreferredContactMethod = request.PreferredContactMethod,
            Message = string.IsNullOrWhiteSpace(request.Message) ? null : request.Message.Trim(),
            ConsentAccepted = request.ConsentAccepted,
            ConsentAcceptedAt = now,
            PrivacyPolicyVersion = string.IsNullOrWhiteSpace(request.PrivacyPolicyVersion) ? null : request.PrivacyPolicyVersion.Trim(),
            SubmissionKey = request.SubmissionKey,
            EnquirySource = request.EnquirySource,
            UtmSource = string.IsNullOrWhiteSpace(request.UtmSource) ? null : request.UtmSource.Trim(),
            UtmMedium = string.IsNullOrWhiteSpace(request.UtmMedium) ? null : request.UtmMedium.Trim(),
            UtmCampaign = string.IsNullOrWhiteSpace(request.UtmCampaign) ? null : request.UtmCampaign.Trim(),
            Status = EnquiryStatus.New,
            CreatedAt = now,
            UpdatedAt = now
        };

        _db.ContactEnquiries.Add(enquiry);
        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException) when (request.SubmissionKey is not null)
        {
            // The same form arrived twice at the same moment and the other one was saved first.
            _db.ChangeTracker.Clear();
            var saved = await FindBySubmissionKeyAsync(request.SubmissionKey.Value, ct);
            if (saved is null)
            {
                throw;
            }
            return saved;
        }

        // Emails go out in the background (EnquiryNotificationWorker), so a slow or failing
        // mail server never delays or breaks the visitor's submission.
        _notificationSignal.Notify();

        return enquiry;
    }

    private async Task<string> GenerateUniqueReferenceAsync(CancellationToken ct)
    {
        for (var attempt = 0; attempt < 5; attempt++)
        {
            var candidate = ReferenceNumberGenerator.Generate();
            var exists = await _db.ContactEnquiries.AnyAsync(e => e.EnquiryReferenceNumber == candidate, ct);
            if (!exists)
            {
                return candidate;
            }
        }

        throw new InvalidOperationException("Unable to generate a unique enquiry reference number.");
    }

    public async Task<ContactEnquiry?> GetByReferenceAsync(string referenceNumber, CancellationToken ct = default)
    {
        return await _db.ContactEnquiries
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.EnquiryReferenceNumber == referenceNumber, ct);
    }

    public async Task<PagedResult<EnquiryListItemResponse>> SearchAsync(
        string? search,
        ProductInterest? product,
        EnquiryStatus? status,
        EnquirySource? source,
        string? city,
        DateTime? fromDate,
        DateTime? toDate,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.ContactEnquiries.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(e =>
                e.FullName.Contains(term) ||
                e.MobileNumber.Contains(term) ||
                (e.OrganizationName != null && e.OrganizationName.Contains(term)) ||
                e.EnquiryReferenceNumber.Contains(term));
        }

        if (product.HasValue)
        {
            query = query.Where(e => e.ProductInterestedIn == product.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(e => e.Status == status.Value);
        }

        if (source.HasValue)
        {
            query = query.Where(e => e.EnquirySource == source.Value);
        }

        if (!string.IsNullOrWhiteSpace(city))
        {
            query = query.Where(e => e.City != null && e.City.Contains(city));
        }

        if (fromDate.HasValue)
        {
            query = query.Where(e => e.CreatedAt >= fromDate.Value);
        }

        if (toDate.HasValue)
        {
            query = query.Where(e => e.CreatedAt <= toDate.Value);
        }

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(e => e.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(e => new EnquiryListItemResponse
            {
                EnquiryId = e.EnquiryId,
                EnquiryReferenceNumber = e.EnquiryReferenceNumber,
                FullName = e.FullName,
                MobileNumber = e.MobileNumber,
                Email = e.Email,
                OrganizationName = e.OrganizationName,
                City = e.City,
                ProductInterestedIn = e.ProductInterestedIn,
                EnquirySource = e.EnquirySource,
                Status = e.Status,
                NextFollowUpDate = e.NextFollowUpDate,
                CreatedAt = e.CreatedAt
            })
            .ToListAsync(ct);

        return new PagedResult<EnquiryListItemResponse>
        {
            Items = items,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<ContactEnquiry?> GetDetailAsync(int enquiryId, CancellationToken ct = default)
    {
        return await _db.ContactEnquiries
            .Include(e => e.Notes.OrderByDescending(n => n.CreatedAt))
            .Include(e => e.StatusHistory)
            .AsSplitQuery()
            .FirstOrDefaultAsync(e => e.EnquiryId == enquiryId, ct);
    }

    public async Task<ContactEnquiry?> UpdateStatusAsync(int enquiryId, UpdateEnquiryStatusRequest request, string changedBy, CancellationToken ct = default)
    {
        var enquiry = await _db.ContactEnquiries.FirstOrDefaultAsync(e => e.EnquiryId == enquiryId, ct);
        if (enquiry is null)
        {
            return null;
        }

        ExpectVersion(enquiry, request.Version);

        // A closing reason belongs only to the Closed status.
        var status = request.Status!.Value;
        var closedReason = status == EnquiryStatus.Closed ? request.ClosedReason : null;
        if (enquiry.Status != status || enquiry.ClosedReason != closedReason)
        {
            _db.EnquiryStatusHistory.Add(new EnquiryStatusHistory
            {
                EnquiryId = enquiry.EnquiryId,
                FromStatus = enquiry.Status,
                ToStatus = status,
                ClosedReason = closedReason,
                ChangedBy = changedBy,
                ChangedAt = DateTime.UtcNow
            });
        }

        enquiry.Status = status;
        enquiry.ClosedReason = closedReason;
        enquiry.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return enquiry;
    }

    public async Task<bool> UpdateFollowUpAsync(int enquiryId, UpdateFollowUpRequest request, CancellationToken ct = default)
    {
        var enquiry = await _db.ContactEnquiries.FirstOrDefaultAsync(e => e.EnquiryId == enquiryId, ct);
        if (enquiry is null)
        {
            return false;
        }

        ExpectVersion(enquiry, request.Version);
        enquiry.NextFollowUpDate = request.NextFollowUpDate?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        enquiry.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    /// <summary>
    /// Marks the enquiry as changed. Saving fails with DbUpdateConcurrencyException when someone
    /// else changed it since <paramref name="expected"/> was read.
    /// </summary>
    private void ExpectVersion(ContactEnquiry enquiry, int? expected)
    {
        if (expected.HasValue)
        {
            _db.Entry(enquiry).Property(e => e.Version).OriginalValue = expected.Value;
        }
        enquiry.Version++;
    }

    /// <summary>Permanently removes everything that identifies the person, including free-text notes.</summary>
    public async Task<bool> AnonymiseAsync(int enquiryId, CancellationToken ct = default)
    {
        var enquiry = await _db.ContactEnquiries.Include(e => e.Notes).FirstOrDefaultAsync(e => e.EnquiryId == enquiryId, ct);
        if (enquiry is null)
        {
            return false;
        }
        if (enquiry.AnonymisedAt is not null)
        {
            return true;
        }

        ExpectVersion(enquiry, null);
        enquiry.FullName = "Details removed";
        enquiry.MobileNumber = string.Empty;
        enquiry.Email = null;
        enquiry.OrganizationName = null;
        enquiry.City = null;
        enquiry.Message = null;
        enquiry.SubmissionKey = null;
        enquiry.NextFollowUpDate = null;
        enquiry.AnonymisedAt = DateTime.UtcNow;
        enquiry.UpdatedAt = enquiry.AnonymisedAt.Value;
        _db.EnquiryNotes.RemoveRange(enquiry.Notes);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    /// <summary>Removes the personal details of enquiries closed and unchanged since the cutoff.</summary>
    public async Task<int> AnonymiseClosedBeforeAsync(DateTime cutoffUtc, CancellationToken ct = default)
    {
        var ids = await _db.ContactEnquiries
            .Where(e => e.Status == EnquiryStatus.Closed && e.AnonymisedAt == null && e.UpdatedAt < cutoffUtc)
            .Select(e => e.EnquiryId)
            .ToListAsync(ct);
        foreach (var id in ids)
        {
            await AnonymiseAsync(id, ct);
            _db.ChangeTracker.Clear();
        }
        return ids.Count;
    }

    public async Task<EnquiryNote?> AddNoteAsync(int enquiryId, string noteText, string createdBy, CancellationToken ct = default)
    {
        // No notes after the details were removed: they could name the person again.
        var exists = await _db.ContactEnquiries.AnyAsync(e => e.EnquiryId == enquiryId && e.AnonymisedAt == null, ct);
        if (!exists)
        {
            return null;
        }

        var note = new EnquiryNote
        {
            EnquiryId = enquiryId,
            Note = noteText.Trim(),
            CreatedBy = createdBy,
            CreatedAt = DateTime.UtcNow
        };

        _db.EnquiryNotes.Add(note);
        await _db.SaveChangesAsync(ct);
        await _db.ContactEnquiries.Where(e => e.EnquiryId == enquiryId)
            .ExecuteUpdateAsync(set => set.SetProperty(e => e.UpdatedAt, note.CreatedAt), ct);
        return note;
    }

    public async Task<EnquiryDashboardSummary> GetDashboardSummaryAsync(CancellationToken ct = default)
    {
        var totalEnquiries = await _db.ContactEnquiries.CountAsync(ct);
        var newEnquiries = await _db.ContactEnquiries.CountAsync(e => e.Status == EnquiryStatus.New, ct);

        // Same rule as the website's src/lib/followUp.ts: India's date, open leads only.
        var today = IndiaTime.DateAt(DateTime.UtcNow);
        var tomorrow = today.AddDays(1);
        var openFollowUps = _db.ContactEnquiries.Where(e =>
            e.NextFollowUpDate != null && e.Status != EnquiryStatus.Converted && e.Status != EnquiryStatus.Closed);
        var followUpsDueToday = await openFollowUps.CountAsync(e => e.NextFollowUpDate >= today && e.NextFollowUpDate < tomorrow, ct);
        var overdueFollowUps = await openFollowUps.CountAsync(e => e.NextFollowUpDate < today, ct);

        var byProduct = await _db.ContactEnquiries
            .GroupBy(e => e.ProductInterestedIn)
            .Select(g => new { Product = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        var byStatus = await _db.ContactEnquiries
            .GroupBy(e => e.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        var bySource = await _db.ContactEnquiries
            .GroupBy(e => e.EnquirySource)
            .Select(g => new { Source = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        var recent = await _db.ContactEnquiries
            .AsNoTracking()
            .OrderByDescending(e => e.CreatedAt)
            .Take(10)
            .Select(e => new EnquiryListItemResponse
            {
                EnquiryId = e.EnquiryId,
                EnquiryReferenceNumber = e.EnquiryReferenceNumber,
                FullName = e.FullName,
                MobileNumber = e.MobileNumber,
                Email = e.Email,
                OrganizationName = e.OrganizationName,
                City = e.City,
                ProductInterestedIn = e.ProductInterestedIn,
                EnquirySource = e.EnquirySource,
                Status = e.Status,
                NextFollowUpDate = e.NextFollowUpDate,
                CreatedAt = e.CreatedAt
            })
            .ToListAsync(ct);

        return new EnquiryDashboardSummary
        {
            TotalEnquiries = totalEnquiries,
            NewEnquiries = newEnquiries,
            FollowUpsDueToday = followUpsDueToday,
            OverdueFollowUps = overdueFollowUps,
            EnquiriesByProduct = byProduct.ToDictionary(x => x.Product.ToString(), x => x.Count),
            EnquiriesByStatus = byStatus.ToDictionary(x => x.Status.ToString(), x => x.Count),
            EnquiriesBySource = bySource.ToDictionary(x => x.Source.ToString(), x => x.Count),
            RecentEnquiries = recent
        };
    }

    public async Task<List<ContactEnquiry>> GetAllForExportAsync(CancellationToken ct = default)
    {
        return await _db.ContactEnquiries.AsNoTracking().OrderByDescending(e => e.CreatedAt).ToListAsync(ct);
    }
}
