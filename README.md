# Vedansh Software Services — Official Website

Marketing website and lead-management system for Vedansh Software Services,
covering two products: **SocietySphere** (Society Management System) and
**EducationSphere** (Education Management System). Product names, positioning,
colors and naming rules are in [PRODUCT_BRANDING_GUIDELINES.md](PRODUCT_BRANDING_GUIDELINES.md).

## Stack

- **Frontend:** React 19 + TypeScript (Vite), React Router, React Hook Form + Zod
- **API:** Node.js functions on Vercel, in the same project as the website (`frontend/api/`, `frontend/server/`)
- **Database:** SQL Server; see [docs/DATABASE.md](docs/DATABASE.md)
- **Email:** Nodemailer through Gmail
- **CI:** GitHub Actions (`.github/workflows/ci.yml`) checks and tests the website and the API, on a real
  SQL Server, on every push and pull request to `main`

See [docs/API.md](docs/API.md) for the API surface and
[docs/ADMIN_PROVISIONING.md](docs/ADMIN_PROVISIONING.md) for creating the first
admin account.

## Project Structure

```
vsite/
├── frontend/                  Website, admin area and API (the Vercel project)
│   ├── src/pages/              Public pages (Home, Solutions, Contact, etc.)
│   ├── src/pages/admin/        Admin dashboard pages (protected)
│   ├── src/components/         Shared UI components (forms, cards, layout)
│   ├── src/lib/                API client, auth context, validation
│   ├── api/                    Vercel Functions: each file is one function
│   ├── server/                 The API's code: router, inquiries, sign-in, users, emails
│   ├── server/database/        SQL scripts that create and update the database
│   ├── api-tests/              Tests of the API
│   └── e2e/                    Browser tests
├── backend/                   The earlier .NET backend. Never deployed; to be removed
├── .github/workflows/          CI (build, test, lint)
└── docs/                       API docs, deployment guide, admin provisioning
```

## Local Development

### Prerequisites

- Node.js 22.12 or later
- SQL Server, only when you work on saved inquiries or the admin area

### Start

```bash
cd frontend
cp .env.example .env.local     # for the API: SQLSERVER_CONNECTION and JWT_SECRET
npm install
npm run dev                    # website: http://localhost:5275
```

With a database, also run:

```bash
npm run db:migrate             # creates or updates the tables; first admin: docs/ADMIN_PROVISIONING.md
npm run dev:api                # API: http://localhost:5280, used by the website through /api
```

### Running Tests / Checks

```bash
# Everything Vercel checks before it publishes: lint, unit and API tests, type check, build, size limit
cd frontend && npm run check

# Unit and API tests. The database tests run only with TEST_SQLSERVER set to the connection string of
# a database whose name ends in _test: they delete everything in it.
cd frontend && npm test

# Browser tests (after the build; uses the installed Google Chrome locally)
cd frontend && npm run test:e2e
```

These same commands run automatically in CI on every push/PR to `main` (see
`.github/workflows/ci.yml`), together with dependency vulnerability scans. See
[docs/VEDANSH_TESTING_STRATEGY.md](docs/VEDANSH_TESTING_STRATEGY.md) for what is
covered and the critical customer journeys.

## Deployment

A push to `main` deploys the website and the API to Vercel. Vercel first runs `npm run check`; when a
part of it fails, nothing is published and the live site keeps its current version. How to connect the database and what to set
is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md); where things stand is in
[PRODUCTION_DEPLOYMENT_GUIDE.md](PRODUCTION_DEPLOYMENT_GUIDE.md) and
[PRODUCTION_LAUNCH_CHECKLIST.md](PRODUCTION_LAUNCH_CHECKLIST.md).

## Admin Dashboard

Once logged in at `/admin/login`, authorized staff can:

- View dashboard KPIs (total/new inquiries, breakdown by product/status)
- Search, filter, and paginate all inquiries
- View full inquiry detail, update status, and set or clear the follow-up date
- Add follow-up notes
- Export to CSV, remove personal details and manage users (Admin role only)

## Interactive Site Features

- **Interactive hero demo** (`components/InteractiveHeroDemo.tsx`) — Society/Education
  tabs with illustrative sample dashboard metrics, clearly labeled as demo data.
- **India city explorer** (`components/CityExplorer.tsx`) — searchable/filterable
  example target markets; selecting a city and product deep-links to `/contact`
  with both pre-filled. Labeled as illustrative markets, not confirmed coverage.
- **Feature explorers** (`components/FeatureExplorer.tsx`) — category-based,
  dynamically updating product feature walkthroughs for both Society
  (`data/societyFeatures.ts`) and Education (`data/educationFeatures.ts`) pages.
- **Public fictional demos** (`/demo/society`, `/demo/education`) — read-only,
  clearly banner-labeled exploration of entirely fictional sample records
  (`data/demoData.ts`). Not connected to the real database or admin system.
- **Multi-step inquiry form** (`components/MultiStepEnquiryForm.tsx`) — a
  4-step flow (Solution → Organization → Contact → Review) with a review
  screen and contact-method buttons on the confirmation screen. On submit it
  opens WhatsApp with the inquiry typed in and emails a copy to our inbox
  through the `/api/inquiry` Vercel Function (`frontend/api/inquiry.js`,
  configured by `GMAIL_APP_PASSWORD`). With `VITE_ENQUIRY_API=true`
  (once the database is connected) it saves the inquiry through `/api/enquiries`
  instead and shows a reference number; the email copy is then the fallback.
- **Searchable FAQ** (`components/SearchableFaq.tsx`) — keyword search plus
  category filters over `data/faqs.ts`.
- **Centralized illustrative-data config** (`data/siteContent.ts`,
  `data/testimonials.ts`) — all sample statistics and the testimonials
  section check a single `VERIFIED_METRICS` / `APPROVED_TESTIMONIALS` constant
  first; when empty (the current state), components render honest
  "illustrative data" / "explore a demo" messaging instead of fabricated
  numbers or fake reviews. Add real, verified figures there — nowhere else —
  once available.

## Known Limitations / Follow-ups

- Legal pages (Privacy Policy, Terms of Use) are drafts and require review by
  a qualified legal professional before production launch.
- Email sending requires a Gmail App Password to be configured; until then
  nobody is emailed about an inquiry.
- The database is not hosted yet; see
  [PRODUCTION_DEPLOYMENT_GUIDE.md](PRODUCTION_DEPLOYMENT_GUIDE.md).

See [docs/VEDANSH_MASTER_TECHNICAL_ASSESSMENT.md](docs/VEDANSH_MASTER_TECHNICAL_ASSESSMENT.md)
for the full technical and business assessment and
[docs/VEDANSH_FUTURE_DEVELOPMENT_ROADMAP.md](docs/VEDANSH_FUTURE_DEVELOPMENT_ROADMAP.md)
for the roadmap. Older reports are in [docs/archive/](docs/archive/).
