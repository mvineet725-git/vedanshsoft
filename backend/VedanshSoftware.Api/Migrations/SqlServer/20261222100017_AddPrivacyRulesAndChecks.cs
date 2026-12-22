using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VedanshSoftware.Api.Migrations.SqlServer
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
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ConsentAcceptedAt",
                table: "ContactEnquiries",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NextNotificationAttemptAt",
                table: "ContactEnquiries",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PrivacyPolicyVersion",
                table: "ContactEnquiries",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "SubmissionKey",
                table: "ContactEnquiries",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Version",
                table: "ContactEnquiries",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "DisabledAt",
                table: "AspNetUsers",
                type: "datetime2",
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
                unique: true,
                filter: "[SubmissionKey] IS NOT NULL");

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
