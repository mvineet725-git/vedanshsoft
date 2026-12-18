using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VedanshSoftware.Api.Migrations.Sqlite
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
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "LastNotificationAttemptAt",
                table: "ContactEnquiries",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NotificationAttempts",
                table: "ContactEnquiries",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "OwnerNotifiedAt",
                table: "ContactEnquiries",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UtmCampaign",
                table: "ContactEnquiries",
                type: "TEXT",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UtmMedium",
                table: "ContactEnquiries",
                type: "TEXT",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UtmSource",
                table: "ContactEnquiries",
                type: "TEXT",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "VisitorConfirmedAt",
                table: "ContactEnquiries",
                type: "TEXT",
                nullable: true);

            // Enquiries saved before the email outbox existed were already emailed (or logged) when
            // they were submitted. Mark them done so the new worker never sends them again.
            migrationBuilder.Sql(
                "UPDATE ContactEnquiries SET OwnerNotifiedAt = CreatedAt, " +
                "VisitorConfirmedAt = CASE WHEN Email IS NULL THEN NULL ELSE CreatedAt END");

            migrationBuilder.CreateTable(
                name: "EnquiryStatusHistory",
                columns: table => new
                {
                    EnquiryStatusHistoryId = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    EnquiryId = table.Column<int>(type: "INTEGER", nullable: false),
                    FromStatus = table.Column<int>(type: "INTEGER", nullable: false),
                    ToStatus = table.Column<int>(type: "INTEGER", nullable: false),
                    ClosedReason = table.Column<int>(type: "INTEGER", nullable: true),
                    ChangedBy = table.Column<string>(type: "TEXT", maxLength: 450, nullable: false),
                    ChangedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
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
