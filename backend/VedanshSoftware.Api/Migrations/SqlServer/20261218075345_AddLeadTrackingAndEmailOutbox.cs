using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VedanshSoftware.Api.Migrations.SqlServer
{
    /// <inheritdoc />
    public partial class AddLeadTrackingAndEmailOutbox : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ClosedReason",
                table: "ContactEnquiries",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "LastNotificationAttemptAt",
                table: "ContactEnquiries",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NotificationAttempts",
                table: "ContactEnquiries",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "OwnerNotifiedAt",
                table: "ContactEnquiries",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UtmCampaign",
                table: "ContactEnquiries",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UtmMedium",
                table: "ContactEnquiries",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UtmSource",
                table: "ContactEnquiries",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "VisitorConfirmedAt",
                table: "ContactEnquiries",
                type: "datetime2",
                nullable: true);

            // Enquiries saved before the email outbox existed were already emailed (or logged) when
            // they were submitted. Mark them done so the new worker never sends them again.
            // EXEC so SQL Server compiles it after the columns above exist (needed when the
            // migration is applied as one script batch rather than by the app).
            migrationBuilder.Sql(
                "EXEC(N'UPDATE [ContactEnquiries] SET [OwnerNotifiedAt] = [CreatedAt], " +
                "[VisitorConfirmedAt] = CASE WHEN [Email] IS NULL THEN NULL ELSE [CreatedAt] END')");

            migrationBuilder.CreateTable(
                name: "EnquiryStatusHistory",
                columns: table => new
                {
                    EnquiryStatusHistoryId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EnquiryId = table.Column<int>(type: "int", nullable: false),
                    FromStatus = table.Column<int>(type: "int", nullable: false),
                    ToStatus = table.Column<int>(type: "int", nullable: false),
                    ClosedReason = table.Column<int>(type: "int", nullable: true),
                    ChangedBy = table.Column<string>(type: "nvarchar(450)", maxLength: 450, nullable: false),
                    ChangedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EnquiryStatusHistory", x => x.EnquiryStatusHistoryId);
                    table.ForeignKey(
                        name: "FK_EnquiryStatusHistory_ContactEnquiries_EnquiryId",
                        column: x => x.EnquiryId,
                        principalTable: "ContactEnquiries",
                        principalColumn: "EnquiryId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ContactEnquiries_OwnerNotifiedAt",
                table: "ContactEnquiries",
                column: "OwnerNotifiedAt");

            migrationBuilder.CreateIndex(
                name: "IX_EnquiryStatusHistory_EnquiryId",
                table: "EnquiryStatusHistory",
                column: "EnquiryId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "EnquiryStatusHistory");

            migrationBuilder.DropIndex(
                name: "IX_ContactEnquiries_OwnerNotifiedAt",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "ClosedReason",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "LastNotificationAttemptAt",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "NotificationAttempts",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "OwnerNotifiedAt",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "UtmCampaign",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "UtmMedium",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "UtmSource",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "VisitorConfirmedAt",
                table: "ContactEnquiries");
        }
    }
}
