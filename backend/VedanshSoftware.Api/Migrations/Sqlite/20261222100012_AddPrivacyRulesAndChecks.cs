using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VedanshSoftware.Api.Migrations.Sqlite
{
    /// <inheritdoc />
    public partial class AddPrivacyRulesAndChecks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "AnonymisedAt",
                table: "ContactEnquiries",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ConsentAcceptedAt",
                table: "ContactEnquiries",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NextNotificationAttemptAt",
                table: "ContactEnquiries",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PrivacyPolicyVersion",
                table: "ContactEnquiries",
                type: "TEXT",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "SubmissionKey",
                table: "ContactEnquiries",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Version",
                table: "ContactEnquiries",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "DisabledAt",
                table: "AspNetUsers",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_EnquiryStatusHistory_ClosedReason",
                table: "EnquiryStatusHistory",
                sql: "[ClosedReason] BETWEEN 0 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "CK_EnquiryStatusHistory_FromStatus",
                table: "EnquiryStatusHistory",
                sql: "[FromStatus] BETWEEN 0 AND 8");

            migrationBuilder.AddCheckConstraint(
                name: "CK_EnquiryStatusHistory_ToStatus",
                table: "EnquiryStatusHistory",
                sql: "[ToStatus] BETWEEN 0 AND 8");

            migrationBuilder.CreateIndex(
                name: "IX_ContactEnquiries_SubmissionKey",
                table: "ContactEnquiries",
                column: "SubmissionKey",
                unique: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_ContactEnquiries_ClosedReason",
                table: "ContactEnquiries",
                sql: "[ClosedReason] IS NULL OR ([Status] = 5 AND [ClosedReason] BETWEEN 0 AND 5)");

            migrationBuilder.AddCheckConstraint(
                name: "CK_ContactEnquiries_ContactMethod",
                table: "ContactEnquiries",
                sql: "[PreferredContactMethod] BETWEEN 0 AND 2");

            migrationBuilder.AddCheckConstraint(
                name: "CK_ContactEnquiries_Product",
                table: "ContactEnquiries",
                sql: "[ProductInterestedIn] BETWEEN 0 AND 3");

            migrationBuilder.AddCheckConstraint(
                name: "CK_ContactEnquiries_Source",
                table: "ContactEnquiries",
                sql: "[EnquirySource] BETWEEN 0 AND 5");

            migrationBuilder.AddCheckConstraint(
                name: "CK_ContactEnquiries_Status",
                table: "ContactEnquiries",
                sql: "[Status] BETWEEN 0 AND 8");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_EnquiryStatusHistory_ClosedReason",
                table: "EnquiryStatusHistory");

            migrationBuilder.DropCheckConstraint(
                name: "CK_EnquiryStatusHistory_FromStatus",
                table: "EnquiryStatusHistory");

            migrationBuilder.DropCheckConstraint(
                name: "CK_EnquiryStatusHistory_ToStatus",
                table: "EnquiryStatusHistory");

            migrationBuilder.DropIndex(
                name: "IX_ContactEnquiries_SubmissionKey",
                table: "ContactEnquiries");

            migrationBuilder.DropCheckConstraint(
                name: "CK_ContactEnquiries_ClosedReason",
                table: "ContactEnquiries");

            migrationBuilder.DropCheckConstraint(
                name: "CK_ContactEnquiries_ContactMethod",
                table: "ContactEnquiries");

            migrationBuilder.DropCheckConstraint(
                name: "CK_ContactEnquiries_Product",
                table: "ContactEnquiries");

            migrationBuilder.DropCheckConstraint(
                name: "CK_ContactEnquiries_Source",
                table: "ContactEnquiries");

            migrationBuilder.DropCheckConstraint(
                name: "CK_ContactEnquiries_Status",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "AnonymisedAt",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "ConsentAcceptedAt",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "NextNotificationAttemptAt",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "PrivacyPolicyVersion",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "SubmissionKey",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "Version",
                table: "ContactEnquiries");

            migrationBuilder.DropColumn(
                name: "DisabledAt",
                table: "AspNetUsers");
        }
    }
}
