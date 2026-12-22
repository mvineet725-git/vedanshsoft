-- The complete database, made from the migrations of the earlier .NET backend. Creates it from
-- nothing, or brings a database made by that backend up to date. Safe to run again.
-- Never edit this file: put every later change in a new numbered file next to it.

IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE TABLE [AspNetRoles] (
        [Id] nvarchar(450) NOT NULL,
        [Name] nvarchar(256) NULL,
        [NormalizedName] nvarchar(256) NULL,
        [ConcurrencyStamp] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetRoles] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE TABLE [AspNetUsers] (
        [Id] nvarchar(450) NOT NULL,
        [DisplayName] nvarchar(max) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UserName] nvarchar(256) NULL,
        [NormalizedUserName] nvarchar(256) NULL,
        [Email] nvarchar(256) NULL,
        [NormalizedEmail] nvarchar(256) NULL,
        [EmailConfirmed] bit NOT NULL,
        [PasswordHash] nvarchar(max) NULL,
        [SecurityStamp] nvarchar(max) NULL,
        [ConcurrencyStamp] nvarchar(max) NULL,
        [PhoneNumber] nvarchar(max) NULL,
        [PhoneNumberConfirmed] bit NOT NULL,
        [TwoFactorEnabled] bit NOT NULL,
        [LockoutEnd] datetimeoffset NULL,
        [LockoutEnabled] bit NOT NULL,
        [AccessFailedCount] int NOT NULL,
        CONSTRAINT [PK_AspNetUsers] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE TABLE [ContactEnquiries] (
        [EnquiryId] int NOT NULL IDENTITY,
        [EnquiryReferenceNumber] nvarchar(20) NOT NULL,
        [FullName] nvarchar(120) NOT NULL,
        [MobileNumber] nvarchar(20) NOT NULL,
        [Email] nvarchar(254) NULL,
        [OrganizationName] nvarchar(150) NULL,
        [OrganizationType] nvarchar(80) NULL,
        [City] nvarchar(100) NULL,
        [ProductInterestedIn] int NOT NULL,
        [PreferredContactMethod] int NULL,
        [Message] nvarchar(2000) NULL,
        [ConsentAccepted] bit NOT NULL,
        [EnquirySource] int NOT NULL,
        [Status] int NOT NULL,
        [AssignedTo] nvarchar(450) NULL,
        [NextFollowUpDate] datetime2 NULL,
        [CreatedAt] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        [UpdatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_ContactEnquiries] PRIMARY KEY ([EnquiryId])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE TABLE [AspNetRoleClaims] (
        [Id] int NOT NULL IDENTITY,
        [RoleId] nvarchar(450) NOT NULL,
        [ClaimType] nvarchar(max) NULL,
        [ClaimValue] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetRoleClaims] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AspNetRoleClaims_AspNetRoles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [AspNetRoles] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE TABLE [AspNetUserClaims] (
        [Id] int NOT NULL IDENTITY,
        [UserId] nvarchar(450) NOT NULL,
        [ClaimType] nvarchar(max) NULL,
        [ClaimValue] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetUserClaims] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AspNetUserClaims_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE TABLE [AspNetUserLogins] (
        [LoginProvider] nvarchar(450) NOT NULL,
        [ProviderKey] nvarchar(450) NOT NULL,
        [ProviderDisplayName] nvarchar(max) NULL,
        [UserId] nvarchar(450) NOT NULL,
        CONSTRAINT [PK_AspNetUserLogins] PRIMARY KEY ([LoginProvider], [ProviderKey]),
        CONSTRAINT [FK_AspNetUserLogins_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE TABLE [AspNetUserRoles] (
        [UserId] nvarchar(450) NOT NULL,
        [RoleId] nvarchar(450) NOT NULL,
        CONSTRAINT [PK_AspNetUserRoles] PRIMARY KEY ([UserId], [RoleId]),
        CONSTRAINT [FK_AspNetUserRoles_AspNetRoles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [AspNetRoles] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_AspNetUserRoles_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE TABLE [AspNetUserTokens] (
        [UserId] nvarchar(450) NOT NULL,
        [LoginProvider] nvarchar(450) NOT NULL,
        [Name] nvarchar(450) NOT NULL,
        [Value] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetUserTokens] PRIMARY KEY ([UserId], [LoginProvider], [Name]),
        CONSTRAINT [FK_AspNetUserTokens_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE TABLE [EnquiryNotes] (
        [EnquiryNoteId] int NOT NULL IDENTITY,
        [EnquiryId] int NOT NULL,
        [Note] nvarchar(2000) NOT NULL,
        [CreatedBy] nvarchar(450) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_EnquiryNotes] PRIMARY KEY ([EnquiryNoteId]),
        CONSTRAINT [FK_EnquiryNotes_ContactEnquiries_EnquiryId] FOREIGN KEY ([EnquiryId]) REFERENCES [ContactEnquiries] ([EnquiryId]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AspNetRoleClaims_RoleId] ON [AspNetRoleClaims] ([RoleId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [RoleNameIndex] ON [AspNetRoles] ([NormalizedName]) WHERE [NormalizedName] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AspNetUserClaims_UserId] ON [AspNetUserClaims] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AspNetUserLogins_UserId] ON [AspNetUserLogins] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AspNetUserRoles_RoleId] ON [AspNetUserRoles] ([RoleId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE INDEX [EmailIndex] ON [AspNetUsers] ([NormalizedEmail]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [UserNameIndex] ON [AspNetUsers] ([NormalizedUserName]) WHERE [NormalizedUserName] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ContactEnquiries_CreatedAt] ON [ContactEnquiries] ([CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ContactEnquiries_EnquiryReferenceNumber] ON [ContactEnquiries] ([EnquiryReferenceNumber]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ContactEnquiries_MobileNumber] ON [ContactEnquiries] ([MobileNumber]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ContactEnquiries_ProductInterestedIn] ON [ContactEnquiries] ([ProductInterestedIn]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ContactEnquiries_Status] ON [ContactEnquiries] ([Status]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_EnquiryNotes_EnquiryId] ON [EnquiryNotes] ([EnquiryId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261016235554_InitialCreate'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261016235554_InitialCreate', N'10.0.16');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261017041015_WidenEnquiryReferenceNumberColumn'
)
BEGIN
    DROP INDEX [IX_ContactEnquiries_EnquiryReferenceNumber] ON [ContactEnquiries];
    DECLARE @var nvarchar(max);
    SELECT @var = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[ContactEnquiries]') AND [c].[name] = N'EnquiryReferenceNumber');
    IF @var IS NOT NULL EXEC(N'ALTER TABLE [ContactEnquiries] DROP CONSTRAINT ' + @var + ';');
    ALTER TABLE [ContactEnquiries] ALTER COLUMN [EnquiryReferenceNumber] nvarchar(30) NOT NULL;
    CREATE UNIQUE INDEX [IX_ContactEnquiries_EnquiryReferenceNumber] ON [ContactEnquiries] ([EnquiryReferenceNumber]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261017041015_WidenEnquiryReferenceNumberColumn'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261017041015_WidenEnquiryReferenceNumberColumn', N'10.0.16');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [ClosedReason] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [LastNotificationAttemptAt] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [NotificationAttempts] int NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [OwnerNotifiedAt] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [UtmCampaign] nvarchar(100) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [UtmMedium] nvarchar(100) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [UtmSource] nvarchar(100) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [VisitorConfirmedAt] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    EXEC(N'UPDATE [ContactEnquiries] SET [OwnerNotifiedAt] = [CreatedAt], [VisitorConfirmedAt] = CASE WHEN [Email] IS NULL THEN NULL ELSE [CreatedAt] END')
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    CREATE TABLE [EnquiryStatusHistory] (
        [EnquiryStatusHistoryId] int NOT NULL IDENTITY,
        [EnquiryId] int NOT NULL,
        [FromStatus] int NOT NULL,
        [ToStatus] int NOT NULL,
        [ClosedReason] int NULL,
        [ChangedBy] nvarchar(450) NOT NULL,
        [ChangedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_EnquiryStatusHistory] PRIMARY KEY ([EnquiryStatusHistoryId]),
        CONSTRAINT [FK_EnquiryStatusHistory_ContactEnquiries_EnquiryId] FOREIGN KEY ([EnquiryId]) REFERENCES [ContactEnquiries] ([EnquiryId]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    CREATE INDEX [IX_ContactEnquiries_OwnerNotifiedAt] ON [ContactEnquiries] ([OwnerNotifiedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    CREATE INDEX [IX_EnquiryStatusHistory_EnquiryId] ON [EnquiryStatusHistory] ([EnquiryId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261218075345_AddLeadTrackingAndEmailOutbox'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261218075345_AddLeadTrackingAndEmailOutbox', N'10.0.16');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [AnonymisedAt] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [ConsentAcceptedAt] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [NextNotificationAttemptAt] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [PrivacyPolicyVersion] nvarchar(20) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [SubmissionKey] uniqueidentifier NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    ALTER TABLE [ContactEnquiries] ADD [Version] int NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    ALTER TABLE [AspNetUsers] ADD [DisabledAt] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    EXEC(N'ALTER TABLE [EnquiryStatusHistory] ADD CONSTRAINT [CK_EnquiryStatusHistory_ClosedReason] CHECK ([ClosedReason] BETWEEN 0 AND 5)');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    EXEC(N'ALTER TABLE [EnquiryStatusHistory] ADD CONSTRAINT [CK_EnquiryStatusHistory_FromStatus] CHECK ([FromStatus] BETWEEN 0 AND 8)');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    EXEC(N'ALTER TABLE [EnquiryStatusHistory] ADD CONSTRAINT [CK_EnquiryStatusHistory_ToStatus] CHECK ([ToStatus] BETWEEN 0 AND 8)');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_ContactEnquiries_SubmissionKey] ON [ContactEnquiries] ([SubmissionKey]) WHERE [SubmissionKey] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    EXEC(N'ALTER TABLE [ContactEnquiries] ADD CONSTRAINT [CK_ContactEnquiries_ClosedReason] CHECK ([ClosedReason] IS NULL OR ([Status] = 5 AND [ClosedReason] BETWEEN 0 AND 5))');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    EXEC(N'ALTER TABLE [ContactEnquiries] ADD CONSTRAINT [CK_ContactEnquiries_ContactMethod] CHECK ([PreferredContactMethod] BETWEEN 0 AND 2)');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    EXEC(N'ALTER TABLE [ContactEnquiries] ADD CONSTRAINT [CK_ContactEnquiries_Product] CHECK ([ProductInterestedIn] BETWEEN 0 AND 3)');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    EXEC(N'ALTER TABLE [ContactEnquiries] ADD CONSTRAINT [CK_ContactEnquiries_Source] CHECK ([EnquirySource] BETWEEN 0 AND 5)');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    EXEC(N'ALTER TABLE [ContactEnquiries] ADD CONSTRAINT [CK_ContactEnquiries_Status] CHECK ([Status] BETWEEN 0 AND 8)');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261222100017_AddPrivacyRulesAndChecks'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261222100017_AddPrivacyRulesAndChecks', N'10.0.16');
END;

COMMIT;
GO

