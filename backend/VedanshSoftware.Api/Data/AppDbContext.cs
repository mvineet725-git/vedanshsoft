using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using VedanshSoftware.Api.Models;

namespace VedanshSoftware.Api.Data;

public class AppDbContext : IdentityDbContext<AdminUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<ContactEnquiry> ContactEnquiries => Set<ContactEnquiry>();
    public DbSet<EnquiryNote> EnquiryNotes => Set<EnquiryNote>();
    public DbSet<EnquiryStatusHistory> EnquiryStatusHistory => Set<EnquiryStatusHistory>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<ContactEnquiry>(entity =>
        {
            entity.HasKey(e => e.EnquiryId);

            entity.ToTable(t =>
            {
                t.HasCheckConstraint("CK_ContactEnquiries_Product", Between<ProductInterest>("ProductInterestedIn"));
                t.HasCheckConstraint("CK_ContactEnquiries_ContactMethod", Between<PreferredContactMethod>("PreferredContactMethod"));
                t.HasCheckConstraint("CK_ContactEnquiries_Source", Between<EnquirySource>("EnquirySource"));
                t.HasCheckConstraint("CK_ContactEnquiries_Status", Between<EnquiryStatus>("Status"));
                t.HasCheckConstraint("CK_ContactEnquiries_ClosedReason",
                    $"[ClosedReason] IS NULL OR ([Status] = {(int)EnquiryStatus.Closed} AND {Between<ClosedReason>("ClosedReason")})");
            });

            entity.HasIndex(e => e.EnquiryReferenceNumber).IsUnique();
            entity.HasIndex(e => e.SubmissionKey).IsUnique();
            entity.HasIndex(e => e.MobileNumber);
            entity.HasIndex(e => e.Status);
            entity.HasIndex(e => e.ProductInterestedIn);
            entity.HasIndex(e => e.CreatedAt);

            entity.Property(e => e.ConsentAccepted).IsRequired();
            entity.Property(e => e.CreatedAt).HasDefaultValueSql(
                Database.IsSqlServer() ? "GETUTCDATE()" : "CURRENT_TIMESTAMP");

            entity.HasMany(e => e.Notes)
                .WithOne(n => n.Enquiry)
                .HasForeignKey(n => n.EnquiryId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(e => e.StatusHistory)
                .WithOne(h => h.Enquiry)
                .HasForeignKey(h => h.EnquiryId)
                .OnDelete(DeleteBehavior.Cascade);

            // Lets the notification worker find unsent emails without scanning the table.
            entity.HasIndex(e => e.OwnerNotifiedAt);
        });

        builder.Entity<EnquiryStatusHistory>(entity =>
        {
            entity.HasKey(h => h.EnquiryStatusHistoryId);
            entity.ToTable(t =>
            {
                t.HasCheckConstraint("CK_EnquiryStatusHistory_FromStatus", Between<EnquiryStatus>("FromStatus"));
                t.HasCheckConstraint("CK_EnquiryStatusHistory_ToStatus", Between<EnquiryStatus>("ToStatus"));
                t.HasCheckConstraint("CK_EnquiryStatusHistory_ClosedReason", Between<ClosedReason>("ClosedReason"));
            });
            entity.HasIndex(h => h.EnquiryId);
        });

        // Every timestamp is saved in UTC, but SQLite and SQL Server datetime2 do not store
        // that, so values read back would be "unspecified" and serialized without a "Z";
        // browsers would then show them in the wrong time zone. Mark them UTC on read.
        var utc = new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<DateTime, DateTime>(
            v => v, v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
        var utcNullable = new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<DateTime?, DateTime?>(
            v => v, v => v.HasValue ? DateTime.SpecifyKind(v.Value, DateTimeKind.Utc) : v);
        foreach (var property in builder.Model.GetEntityTypes().SelectMany(t => t.GetProperties()))
        {
            if (property.ClrType == typeof(DateTime))
            {
                property.SetValueConverter(utc);
            }
            else if (property.ClrType == typeof(DateTime?))
            {
                property.SetValueConverter(utcNullable);
            }
        }

        builder.Entity<EnquiryNote>(entity =>
        {
            entity.HasKey(n => n.EnquiryNoteId);
            entity.HasIndex(n => n.EnquiryId);
        });
    }

    /// <summary>The database's own check that a column holds one of the enum's values (an empty value passes).</summary>
    private static string Between<TEnum>(string column) where TEnum : struct, Enum
    {
        var values = Enum.GetValues<TEnum>().Select(v => Convert.ToInt32(v)).ToList();
        return $"[{column}] BETWEEN {values.Min()} AND {values.Max()}";
    }
}
