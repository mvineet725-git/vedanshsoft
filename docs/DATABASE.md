# Database Schema & Operations

## Schema Overview

EF Core model definitions live in
[backend/VedanshSoftware.Api/Models/](../backend/VedanshSoftware.Api/Models/)
and [backend/VedanshSoftware.Api/Data/AppDbContext.cs](../backend/VedanshSoftware.Api/Data/AppDbContext.cs).

SQLite and SQL Server each have their own migration history, because ASP.NET
Identity's string primary keys map to an unconstrained `TEXT` column in SQLite
but must be a bounded `nvarchar(450)` to be usable as a SQL Server index/key
column:

- `backend/VedanshSoftware.Api/Migrations/Sqlite/` — SQLite migrations, tied to `AppDbContext`.
- `backend/VedanshSoftware.Api/Migrations/SqlServer/` — SQL Server migrations, tied to `SqlServerAppDbContext` (a thin subclass of `AppDbContext` that exists only to give this set its own migration identity; see [Data/SqlServerAppDbContext.cs](../backend/VedanshSoftware.Api/Data/SqlServerAppDbContext.cs)). `Program.cs` registers `SqlServerAppDbContext` as the runtime implementation for `AppDbContext` when `DatabaseProvider=SqlServer`, so these are the migrations actually applied.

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
| ProductInterestedIn | int (enum) | Indexed |
| PreferredContactMethod | int (enum), nullable | |
| Message | nvarchar(2000), nullable | |
| ConsentAccepted | bit, required | |
| ConsentAcceptedAt | datetime2, nullable | When consent was given |
| PrivacyPolicyVersion | nvarchar(20), nullable | Date of the privacy policy the visitor agreed to |
| SubmissionKey | nullable, unique | One per filled-in form, so a double click or retry is saved once |
| EnquirySource | int (enum) | |
| Status | int (enum) | Indexed; default `New` |
| AssignedTo | nvarchar(450), nullable | Not used yet: no screen or API sets it |
| NextFollowUpDate | datetime2, nullable | A calendar date in India, stored as midnight UTC |
| ClosedReason | int (enum), nullable | Set only with Status `Closed` |
| UtmSource / UtmMedium / UtmCampaign | nvarchar(100), nullable | Campaign the visitor came from |
| OwnerNotifiedAt / VisitorConfirmedAt | datetime2, nullable | Email outbox: when each email went out (`OwnerNotifiedAt` indexed) |
| NotificationAttempts | int, default 0 | Failed email attempts (the worker stops at 5) |
| LastNotificationAttemptAt | datetime2, nullable | |
| NextNotificationAttemptAt | datetime2, nullable | When the next email attempt is due |
| CreatedAt | datetime2 | Indexed; default `CURRENT_TIMESTAMP` (SQLite) / `GETUTCDATE()` (SQL Server) |
| UpdatedAt | datetime2 | |
| AnonymisedAt | datetime2, nullable | When the personal details were removed |
| Version | concurrency token | Changes with every edit; an edit based on an older version gets 409 |

CHECK constraints refuse unknown enum numbers and a closing reason on an inquiry that is not closed;
see `AppDbContext` for the exact rules.

### `EnquiryNotes`

| Column | Type | Notes |
|---|---|---|
| EnquiryNoteId | int, PK, identity | |
| EnquiryId | int, FK → ContactEnquiries, cascade delete | Indexed |
| Note | nvarchar(2000) | |
| CreatedBy | nvarchar(450) | Admin email |
| CreatedAt | datetime2 | |

### `EnquiryStatusHistory`

| Column | Type | Notes |
|---|---|---|
| EnquiryStatusHistoryId | int, PK, identity | |
| EnquiryId | int, FK → ContactEnquiries, cascade delete | Indexed |
| FromStatus / ToStatus | int (enum) | |
| ClosedReason | int (enum), nullable | |
| ChangedBy | nvarchar(450) | Admin email |
| ChangedAt | datetime2 | |

All timestamps are stored in UTC and marked UTC when read (see `AppDbContext`), so the API
returns them with a `Z` suffix.

### Identity Tables

Standard ASP.NET Core Identity tables (`AspNetUsers`, `AspNetRoles`,
`AspNetUserRoles`, etc.) store admin/staff accounts. `AspNetUsers` is extended
with `DisplayName`, `CreatedAt` and `DisabledAt` via the `AdminUser` entity
([Models/AdminUser.cs](../backend/VedanshSoftware.Api/Models/AdminUser.cs)).
Passwords are hashed by ASP.NET Core Identity's `PasswordHasher` — never
stored in plaintext or reversibly encrypted.

## Enum Reference

See [docs/API.md](API.md) for the integer values of `ProductInterestedIn`,
`PreferredContactMethod`, `Status`, and `EnquirySource`.

## Migrations

A model change needs one migration for each database. `--context` chooses which:

```bash
cd backend/VedanshSoftware.Api

# SQLite (local development)
dotnet ef migrations add <Name> --context AppDbContext --output-dir Migrations/Sqlite

# SQL Server (production)
dotnet ef migrations add <Name> --context SqlServerAppDbContext --output-dir Migrations/SqlServer
```

No server is contacted to create a migration. Commands that do need a database
(`database update`, `migrations remove`) take `--connection "<connection string>"`.

In a SQL Server migration, wrap any `migrationBuilder.Sql(...)` that uses a column added in the same
migration in `EXEC(N'...')`, so the idempotent script also works as one batch.

In normal operation, migrations are applied automatically at application
startup (see `Program.cs`), so a manual `database update` is only needed for
controlled production rollouts (see [DEPLOYMENT.md](DEPLOYMENT.md) §6).

## Backup & Restore

### SQLite (development)

The entire database is the single file `vedansh.db` (plus `-shm`/`-wal`
sidecar files while the app is running). To back up:

```bash
# Stop the app first, or use the SQLite online backup API for a live copy
cp vedansh.db vedansh.db.bak-$(date +%Y%m%d)
```

To restore, stop the app, replace `vedansh.db` with the backup file, and
restart.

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
- **Automatically:** `Retention__AnonymiseClosedAfterMonths` does the same for inquiries that have
  been `Closed` for that many months. It is **off (0) until the business owner chooses a period**.

Backups still hold the removed details until they expire, so keep backup retention short enough to
honour a deletion request, and remove the details again after restoring an older backup.
