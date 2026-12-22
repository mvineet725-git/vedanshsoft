-- Which contacts each user has seen on which day, so an Admin notices when someone copies many of them.
-- The host keeps its logs for an hour or a day only, so a line in the log is not enough. Kept for 90
-- days (see server/contactViews.js). Holds no personal details, only the ids of the user and the inquiry.
SET XACT_ABORT ON;
GO

IF OBJECT_ID(N'[ContactViews]') IS NULL
    CREATE TABLE [ContactViews] (
        [ViewedOn] date NOT NULL,
        [UserId] nvarchar(450) NOT NULL,
        [EnquiryId] int NOT NULL,
        CONSTRAINT [PK_ContactViews] PRIMARY KEY ([ViewedOn], [UserId], [EnquiryId]),
        CONSTRAINT [FK_ContactViews_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_ContactViews_ContactEnquiries_EnquiryId] FOREIGN KEY ([EnquiryId]) REFERENCES [ContactEnquiries] ([EnquiryId]) ON DELETE CASCADE
    );
GO
