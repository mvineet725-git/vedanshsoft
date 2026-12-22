# Admin Account Provisioning

> The website hides the `/admin` pages unless it is built with
> `VITE_ENABLE_ADMIN=true` (see `frontend/.env.example`). Set that in Vercel once
> the backend API is hosted, then redeploy.

There is no public admin registration page and no hardcoded default production
password. The first admin account is created via environment variables read once
at application startup by `AdminSeeder` ([backend/VedanshSoftware.Api/Data/AdminSeeder.cs](../backend/VedanshSoftware.Api/Data/AdminSeeder.cs)).

## How it works

On every startup, the API:

1. Ensures the `Admin` and `Staff` roles exist.
2. Checks the environment variables `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD`.
   - If either is missing, seeding is skipped (logged as informational) and nothing happens.
   - If both are present and no user with that email already exists, an admin account
     is created with the `Admin` role.
   - If a user with that email already exists, seeding is skipped.

This means seeding is **idempotent and safe** to leave configured across restarts.

## Local development

Use .NET user-secrets or your shell environment, never `appsettings.json`:

```bash
cd backend/VedanshSoftware.Api
dotnet user-secrets set "Jwt:Secret" "<a long random string>"
```

```powershell
$env:ADMIN_SEED_EMAIL = "owner@example.com"
$env:ADMIN_SEED_PASSWORD = "A-Strong-Temp-Password1!"
dotnet run
```

After the first successful run, **remove or change these environment variables**
(or change the account's password from the admin UI) so the seed credentials are
not left active indefinitely.

## Production

Set `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` as secure environment variables
on your hosting platform (see [DEPLOYMENT.md](DEPLOYMENT.md) for provider-specific
instructions) for the first deploy only. After confirming you can log in:

1. Log into the admin dashboard with the seeded credentials.
2. Change the password immediately under **Change Password**.
3. Remove the `ADMIN_SEED_PASSWORD` environment variable from your hosting
   configuration so it cannot be reused or leaked via environment dumps.

## Password policy

Enforced by ASP.NET Core Identity (`Program.cs`):

- Minimum length: 10 characters
- Requires uppercase, digit, and a non-alphanumeric character
- Account lockout after 5 failed attempts for 15 minutes

## Adding and removing people

An Admin does this under **Users** in the dashboard:

- **Add a user** with a first password and a role. `Staff` can view and update inquiries; `Admin` can
  also export, remove personal details and manage users. Ask them to change the password.
- **Reset password** for someone who forgot it.
- **Disable** someone who leaves. They are signed out at once.

If the only Admin is locked out, set `ADMIN_SEED_EMAIL` to a **new** address with
`ADMIN_SEED_PASSWORD`, restart once, sign in, reset the old account, then remove both variables.
