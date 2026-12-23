# Database Schema & Operations

## Schema Overview

SQL Server 2017 or later. The scripts in [frontend/server/database/](../frontend/server/database/)
create it from nothing and are the only place where its structure is defined. `001-base.sql` was made
from the migrations of the earlier .NET backend, so a database made by that backend is brought up to
date and keeps its data.

### `ContactEnquiries`

| Column | Type | Notes |
|---|---|---|
| EnquiryId | int, PK, identity | |
| EnquiryReferenceNumber | nvarchar(30) | Unique index, format `VSS-YYYYMMDD-XXXXXXXXX` |
| FullName | nvarchar(120) | |
| MobileNumber | nvarchar(20) | Indexed; stored as `+91XXXXXXXXXX` (or `+<digits>`) since 18 Dec 2026 |
| Email | nvarchar(254), nullable | |
| OrganizationName | nvarchar(150), nullable | |
| OrganizationType | nvarchar(80), nullable | |
| City | nvarchar(100), nullable | |
| ProductInterestedIn | int (enum) | Indexed with `CreatedAt` |
| PreferredContactMethod | int (enum), nullable | |
| Message | nvarchar(2000), nullable | |
| ConsentAccepted | bit, required | |
| ConsentAcceptedAt | datetime2, nullable | When consent was given |
| PrivacyPolicyVersion | nvarchar(20), nullable | Date of the privacy policy the visitor agreed to |
| SubmissionKey | nullable, unique | One per filled-in form, so a double click or retry is saved once |
| EnquirySource | int (enum) | |
| Status | int (enum) | Indexed with `CreatedAt`; starts as `New` |
| AssignedTo | nvarchar(450), FK → AspNetUsers, nullable | Not used yet: no screen or API sets it |
| NextFollowUpDate | datetime2, nullable | A calendar date in India, stored as midnight UTC |
| ClosedReason | int (enum), nullable | Set only with Status `Closed` |
| UtmSource / UtmMedium / UtmCampaign | nvarchar(100), nullable | Campaign the visitor came from |
| OwnerNotifiedAt / VisitorConfirmedAt | datetime2, nullable | Email outbox: when each email went out, or for the visitor when no second one was due that day |
| NotificationAttempts | int, default 0 | Failed email attempts (the worker stops at 5) |
| LastNotificationAttemptAt | datetime2, nullable | |
| NextNotificationAttemptAt | datetime2, nullable | When the next email attempt is due |
| CreatedAt | datetime2 | Indexed together with the searched columns; default `GETUTCDATE()` |
| UpdatedAt | datetime2 | |
| AnonymisedAt | datetime2, nullable | When the personal details were removed |
| Version | concurrency token | Changes with every edit; an edit based on an older version gets 409 |

CHECK constraints refuse unknown enum numbers and a closing reason on an inquiry that is not closed;
see the scripts for the exact rules.

### `EnquiryNotes`

| Column | Type | Notes |
|---|---|---|
| EnquiryNoteId | int, PK, identity | |
| EnquiryId | int, FK → ContactEnquiries, cascade delete | Indexed |
| Note | nvarchar(2000) | |
| CreatedBy | nvarchar(450) | Email address of the writer at that time |
| CreatedByUserId | nvarchar(450), FK → AspNetUsers, nullable | The writer; empty only on old rows without a matching user |
| CreatedAt | datetime2 | |

### `EnquiryStatusHistory`

| Column | Type | Notes |
|---|---|---|
| EnquiryStatusHistoryId | int, PK, identity | |
| EnquiryId | int, FK → ContactEnquiries, cascade delete | Indexed |
| FromStatus / ToStatus | int (enum) | |
| ClosedReason | int (enum), nullable | Set only when `ToStatus` is `Closed` |
| ChangedBy | nvarchar(450) | Email address of the user at that time |
| ChangedByUserId | nvarchar(450), FK → AspNetUsers, nullable | The user; empty only on old rows without a matching user |
| ChangedAt | datetime2 | |

All timestamps are stored in UTC and read as UTC, so the API
returns them with a `Z` suffix.

### Identity Tables

Standard ASP.NET Core Identity tables (`AspNetUsers`, `AspNetRoles`,
`AspNetUserRoles`, etc.) store admin/staff accounts. `AspNetUsers` is extended
with `DisplayName`, `CreatedAt`, `DisabledAt` and `TemporaryPasswordUntil` (until when a password from an
administrator works; empty once the user has chosen their own). Passwords are stored only as PBKDF2 hashes, in the
format of ASP.NET Core Identity ([passwords.js](../frontend/server/passwords.js)).

### `ContactViews`

| Column | Type | Notes |
|---|---|---|
| ViewedOn | date, PK | The day in India |
| UserId | nvarchar(450), PK, FK → AspNetUsers | Who saw the contact details |
| EnquiryId | int, PK, FK → ContactEnquiries | Whose contact details |

One row for each contact a user has seen on a day: in a list, the details, the dashboard or an export. The
**Users** page shows the numbers, so copying the whole list does not go unnoticed. Rows older than 90 days
are deleted by `/api/jobs`.

### `RateLimits`

How often something happened lately: inquiries and sign-in attempts of an address, attempts for an
account, and emails ([rateLimit.js](../frontend/server/rateLimit.js) lists the limits). Also remembers for
90 days from which addresses an account signed in, and which sessions were ended with Sign Out. Holds only
a hash, never an address or email itself. Expired rows are deleted by `/api/jobs`.

## Enum Reference

See [docs/API.md](API.md) for the integer values of `ProductInterestedIn`,
`PreferredContactMethod`, `Status`, and `EnquirySource`.

## Changing the structure

1. Add a new file with the next number, for example `006-lead-owner.sql`. Never edit an earlier file.
2. Every script runs each time, so write it to be harmless when repeated, for example
   `IF COL_LENGTH('ContactEnquiries', 'Owner') IS NULL ALTER TABLE ...`. Put `GO` on a line of its own
   before a statement that uses a column added just above it.
3. Only add things. The website and the database are never changed at the same instant, so the previous
   release must keep working with the new structure.
4. Back up, then run `npm run db:migrate` in `frontend/` (see [DEPLOYMENT.md](DEPLOYMENT.md) section 2).

## Backup & Restore

### SQL Server (production)

**Backup:**

```sql
BACKUP DATABASE vsite
TO DISK = 'vsite.bak'
WITH FORMAT, COMPRESSION;
```

On Azure SQL Database, use the built-in automated backup/point-in-time
restore feature instead (enabled by default) rather than manual `BACKUP`
statements, which Azure SQL does not support directly.

**Restore:**

```sql
RESTORE DATABASE vsite
FROM DISK = 'vsite.bak'
WITH REPLACE;
```

**Recommended schedule:** nightly full backup, retained for at least 7 days,
plus weekly backups retained for 4 weeks. Automate via SQL Server Agent (self-
managed) or your cloud provider's managed backup policy. Test the restore
procedure periodically against a non-production instance.

## Data Retention

Personal details can be removed in two ways. Both are permanent and keep the row itself (product,
status, dates, campaign), so the reports stay correct:

- **On request:** an Admin opens the inquiry and chooses "Remove personal details". Name, mobile,
  email, organization, city, message and notes are cleared.
- **Automatically:** `RETENTION_MONTHS` does the same for inquiries that have
  been `Closed` for that many months. It is **off (0) until the business owner chooses a period**.

Backups still hold the removed details until they expire, so keep backup retention short enough to
honour a deletion request, and remove the details again after restoring an older backup.
