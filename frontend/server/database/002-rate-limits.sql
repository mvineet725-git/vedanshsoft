-- How often an address has used the form or the sign-in page lately. Vercel runs several copies
-- of the API, so the count must be kept where all of them see it. Holds no IP addresses, only hashes.
IF OBJECT_ID(N'[RateLimits]') IS NULL
    CREATE TABLE [RateLimits] (
        [LimitKey] char(64) NOT NULL,
        [Hits] int NOT NULL,
        [ExpiresAt] datetime2 NOT NULL,
        CONSTRAINT [PK_RateLimits] PRIMARY KEY ([LimitKey])
    );
GO
