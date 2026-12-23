# Deployment Guide

Everything except the database runs in one Vercel project: the website, the admin area and the API.

```
[ Visitors and staff ] --> [ Vercel: website + API functions ] --> [ SQL Server on a hosted server ]
                                        |
                                        +--> [ Gmail ] (inquiry emails)
```

A push to `main` puts the website and the API live together, but only when `npm run check` passes on
Vercel (`buildCommand` in `frontend/vercel.json`): lint, unit and API tests, type check, build and size
limit. When a part fails, nothing is published, the live site keeps its current version, and the commit
gets a red mark on GitHub. The browser tests and the tests on SQL Server run on GitHub at the same time;
when one of those fails, go back as described in section 7. The root folder of the Vercel project is
`frontend/`. The API is one function, `frontend/api/backend.js`; its code is in `frontend/server/`.

## 1. Prepare the database

1. Get a SQL Server 2017 or later (or Azure SQL) with **automatic backups**, and create an empty
   database. To move an existing database, restore its backup there instead: the tables and passwords
   stay valid.

   On your own SQL Server, also turn on the setting below. The admin area then never waits for an
   inquiry that is being saved. Azure SQL has it on already.

   ```sql
   ALTER DATABASE [your-database] SET READ_COMMITTED_SNAPSHOT ON WITH ROLLBACK IMMEDIATE;
   ```

2. Make two logins, each with its own long random password:
   - one for the API, with only `db_datareader` and `db_datawriter` on this database;
   - one for database changes, with `db_owner`. Keep it off Vercel.
3. Use an encrypted connection with a valid certificate (`Encrypt=true`, without `TrustServerCertificate`).
4. Decide how Vercel may reach it. Vercel functions have no fixed address by default, so choose one:
   - **Recommended:** turn on [Static IPs](https://vercel.com/docs/connectivity/static-ips) in Vercel
     (a paid option) and let the database's firewall accept only those addresses.
   - Without it, the database port must be open to the internet. Then the login is the only protection.
5. In Vercel > Project > Settings > Functions, choose the region nearest to the database. The default is
   in the United States, which would make every page of the admin area slower with a database in India.

## 2. Create or update the tables

Do this from your own computer, before the first start and before every release with a new file in
`frontend/server/database/`. **Back up the database first.**

```bash
cd frontend
cp .env.example .env.local     # fill in SQLSERVER_CONNECTION with the db_owner login
npm run db:migrate             # prints the database name, then each script
```

The scripts can run again without harm. For the first administrator, see
[ADMIN_PROVISIONING.md](ADMIN_PROVISIONING.md).

## 3. Settings in Vercel

Add these under Project > Settings > Environment Variables, for **Production** only, then redeploy.
Details: [PRODUCTION_ENVIRONMENT_VARIABLES.md](../PRODUCTION_ENVIRONMENT_VARIABLES.md).

- [ ] `SQLSERVER_CONNECTION`: the API login, marked Sensitive
- [ ] `JWT_SECRET`: a new random value of at least 32 characters, marked Sensitive
- [ ] `GMAIL_APP_PASSWORD`: working, so `/api/inquiry-health` answers `{"ok":true}`
- [ ] `RETENTION_MONTHS`: only when a period has been chosen

First redeploy with only these and check that `/api/health` answers `healthy`. Then add
`VITE_ENQUIRY_API=true` (save inquiries) and `VITE_ENABLE_ADMIN=true` (admin area) and redeploy again.
Until then the website works as before, without the database.

## 4. Check after the release

- [ ] `https://www.vedanshsoft.com/api/health` returns 200 `healthy`
- [ ] A test inquiry shows a reference number, both emails arrive, and it appears in `/admin`
- [ ] `/api/enquiries` without signing in returns 401; a `Staff` user cannot export (403)

## 5. Work that runs by itself

`/api/jobs` sends emails that failed earlier and removes old personal details. The Uptime workflow calls
it every 15 minutes and Vercel once a day (`crons` in `frontend/vercel.json`). It needs no password: it
only does what is already due.

## 6. Watching it

- `.github/workflows/uptime.yml` checks the site and the jobs every 15 minutes and emails you when
  something fails. Red means that the site itself has a problem. Add
  `expect "/api/health" 200 "healthy"` there once the database is connected.
- `.github/workflows/email-check.yml` checks every 3 hours that inquiry emails can be sent. It stays green
  with a warning until `GMAIL_APP_PASSWORD` holds an app password from Google (16 letters, not the
  password of the account). After that it fails when the sign-in stops working.
- Errors are in Vercel > Project > Logs. Logs hold reference numbers and user ids, never names or numbers.
  `CRITICAL: gave up on the emails` means that you must contact that visitor yourself.

## 7. Going back

- **Database trouble:** the form emails the inquiry by itself while the API does not answer. To stop using
  the database altogether, set `VITE_ENQUIRY_API` to `false` and redeploy.
- **A bad release:** in Vercel > Deployments, choose the previous one and "Instant Rollback".
- **The database:** restore the backup from before the change. Inquiries saved after it are lost, so this is
  a last resort. New scripts only add things, so the previous release keeps working with them.
