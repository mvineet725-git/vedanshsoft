# Website, admin area and API

This folder is the Vercel project. How to start it and run the tests is in the [main README](../README.md).

| Folder | Content |
|---|---|
| `src/` | The React website and admin area |
| `api/` | Vercel Functions: each file is one function |
| `server/` | The API behind `api/backend.js`; its SQL scripts are in `server/database/` |
| `api-tests/`, `e2e/` | API tests (Vitest) and browser tests (Playwright) |
| `scripts/` | Size limit of the build, and the daily check of the live site |

`npm run check` runs what Vercel checks before it publishes: lint, unit and API tests, type check, build
and size limit. When a part fails, the live site keeps its current version.
