# Production Deployment: Current State

How to deploy is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). This page says where things stand.

| Part | Status |
|---|---|
| **Website** | Live on Vercel at `https://www.vedanshsoft.com`. Every push to `main` deploys it. |
| **API** | Rebuilt in Node.js on 22 Dec 2026 so that it runs on Vercel with the website, on the same address. It answers "not set up yet" until the database is connected. |
| **Database** | Not hosted yet. SQL Server; the scripts are in `frontend/server/database/`. |
| **CI** | `.github/workflows/ci.yml` tests everything on each push and pull request to `main`, the API on a real SQL Server. |
| **Earlier .NET backend** | Still in `backend/`, never deployed. To be removed once the new API is live. |

## Still to decide or do (owner)

1. Choose where SQL Server is hosted, with automatic backups.
2. Choose how Vercel reaches it: Vercel Static IPs (paid), or an open database port.
3. Follow `docs/DEPLOYMENT.md` sections 1 to 4.
4. Complete [PRODUCTION_LAUNCH_CHECKLIST.md](PRODUCTION_LAUNCH_CHECKLIST.md).

A separate test database with its own settings for Vercel's **Preview** environment lets you try later
changes before they reach the real data. Never give Preview the production connection.
