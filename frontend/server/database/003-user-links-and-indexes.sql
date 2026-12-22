-- Corrections from the design review of December 2026. Adds links, a rule and better indexes, and
-- removes four indexes that are replaced or were never used. No table or column is removed.
SET XACT_ABORT ON;
GO

-- Who wrote a note, changed a status or looks after an inquiry is now a real link to the user. The
-- email address next to it stays: it shows who that was at the time.
IF COL_LENGTH(N'EnquiryNotes', N'CreatedByUserId') IS NULL
    ALTER TABLE [EnquiryNotes] ADD [CreatedByUserId] nvarchar(450) NULL
        CONSTRAINT [FK_EnquiryNotes_AspNetUsers_CreatedByUserId] FOREIGN KEY REFERENCES [AspNetUsers] ([Id]);
IF COL_LENGTH(N'EnquiryStatusHistory', N'ChangedByUserId') IS NULL
    ALTER TABLE [EnquiryStatusHistory] ADD [ChangedByUserId] nvarchar(450) NULL
        CONSTRAINT [FK_EnquiryStatusHistory_AspNetUsers_ChangedByUserId] FOREIGN KEY REFERENCES [AspNetUsers] ([Id]);
IF OBJECT_ID(N'[FK_ContactEnquiries_AspNetUsers_AssignedTo]') IS NULL
    ALTER TABLE [ContactEnquiries] WITH CHECK ADD CONSTRAINT [FK_ContactEnquiries_AspNetUsers_AssignedTo]
        FOREIGN KEY ([AssignedTo]) REFERENCES [AspNetUsers] ([Id]);
GO

-- Fills the links of rows that were written before this script or by an earlier release.
UPDATE n SET [CreatedByUserId] = u.[Id]
FROM [EnquiryNotes] n JOIN [AspNetUsers] u ON u.[NormalizedUserName] = UPPER(n.[CreatedBy])
WHERE n.[CreatedByUserId] IS NULL;
UPDATE h SET [ChangedByUserId] = u.[Id]
FROM [EnquiryStatusHistory] h JOIN [AspNetUsers] u ON u.[NormalizedUserName] = UPPER(h.[ChangedBy])
WHERE h.[ChangedByUserId] IS NULL;
GO

-- Only a closed inquiry (status 5) has a closing reason. ContactEnquiries already had this rule.
IF OBJECT_ID(N'[CK_EnquiryStatusHistory_ReasonNeedsClosed]') IS NULL
    ALTER TABLE [EnquiryStatusHistory] WITH CHECK ADD CONSTRAINT [CK_EnquiryStatusHistory_ReasonNeedsClosed]
        CHECK ([ClosedReason] IS NULL OR [ToStatus] = 5);
GO

-- Lists show the newest first, so the filter indexes hold the date as well. The third index also
-- holds the columns to search and filter by: before, a search had to look up every inquiry one by one.
IF INDEXPROPERTY(OBJECT_ID(N'[ContactEnquiries]'), N'IX_ContactEnquiries_Status_CreatedAt', 'IndexID') IS NULL
    CREATE INDEX [IX_ContactEnquiries_Status_CreatedAt] ON [ContactEnquiries] ([Status], [CreatedAt]);
IF INDEXPROPERTY(OBJECT_ID(N'[ContactEnquiries]'), N'IX_ContactEnquiries_ProductInterestedIn_CreatedAt', 'IndexID') IS NULL
    CREATE INDEX [IX_ContactEnquiries_ProductInterestedIn_CreatedAt] ON [ContactEnquiries] ([ProductInterestedIn], [CreatedAt]);
IF INDEXPROPERTY(OBJECT_ID(N'[ContactEnquiries]'), N'IX_ContactEnquiries_CreatedAt_Search', 'IndexID') IS NULL
    CREATE INDEX [IX_ContactEnquiries_CreatedAt_Search] ON [ContactEnquiries] ([CreatedAt])
        INCLUDE ([FullName], [MobileNumber], [OrganizationName], [EnquiryReferenceNumber], [City], [Status], [ProductInterestedIn]);
GO

DROP INDEX IF EXISTS [IX_ContactEnquiries_Status] ON [ContactEnquiries];
DROP INDEX IF EXISTS [IX_ContactEnquiries_ProductInterestedIn] ON [ContactEnquiries];
DROP INDEX IF EXISTS [IX_ContactEnquiries_CreatedAt] ON [ContactEnquiries];
DROP INDEX IF EXISTS [IX_ContactEnquiries_OwnerNotifiedAt] ON [ContactEnquiries]; -- no request used it
GO
