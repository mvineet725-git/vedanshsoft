-- A password that an administrator chose, for a new user or after a reset, works only until this moment, and
-- the user must replace it at the first sign-in. NULL means that the user chose the password.
SET XACT_ABORT ON;
GO

IF COL_LENGTH(N'AspNetUsers', N'TemporaryPasswordUntil') IS NULL
    ALTER TABLE [AspNetUsers] ADD [TemporaryPasswordUntil] datetime2 NULL;
GO
