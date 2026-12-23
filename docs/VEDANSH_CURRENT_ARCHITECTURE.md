# Vedansh Software Services: Current Architecture

> **Changed on 22 Dec 2026:** the API was rebuilt in Node.js and now runs on Vercel together with the
> website, on the same address. What this page says about the ASP.NET Core backend, its hosting,
> `VITE_API_BASE_URL` and SQLite describes the earlier version. Current documents: [API.md](API.md),
> [DATABASE.md](DATABASE.md) and [DEPLOYMENT.md](DEPLOYMENT.md).

**Assessment date:** 14 December 2026 · **Code version assessed:** commit `fdb35eb` on `main`
**Part of:** [Master Technical Assessment](VEDANSH_MASTER_TECHNICAL_ASSESSMENT.md)

This document describes the system as it exists and runs today. Every statement comes from reading the repository or checking the live site; where something could not be checked, that is said.

---

## 1. What runs in production today

| Part | Status | Where |
|---|---|---|
| Marketing website (React single-page app) | **Live** | Vercel, `https://www.vedanshsoft.com` |
| Inquiry handling | **Live, no server**: inquiries go out as a pre-filled WhatsApp message (with an email fallback) | Visitor's own WhatsApp or email app |
| Backend API (ASP.NET Core) | **Built and tested, not hosted** (hosting deferred by the owner) | Repository only |
| Database (SQL Server in production, SQLite locally) | **Not provisioned** | — |
| Admin inquiry dashboard (`/admin`) | **Built, not published**: it is only part of the website when that is built with `VITE_ENABLE_ADMIN=true`; `/admin/login` shows the 404 page on the live site | Repository only |
| Automatic emails (owner notification and visitor confirmation) | **Built, not running**, because they live in the backend | Repository only |

The live site is a **static, frontend-only deployment**. It needs no database, server or secrets to run.

## 2. Repository layout

```
vsite/
├─ frontend/                 React 19 + TypeScript + Vite (the live website)
│  ├─ src/pages/             25 page components (21 public incl. 404, 4 admin); 8 articles share one template
│  ├─ src/components/        ~30 UI components (forms, product sections, demos, SEO)
│  ├─ src/data/              All site copy: products, FAQs, articles, cities, demo data
│  ├─ src/lib/               products.ts (central branding), api.ts, analytics.ts, validation.ts
│  ├─ public/                sitemap.xml, robots.txt, OG images, product marks
│  ├─ vite.config.ts         Build, incl. a plugin that writes product-specific HTML heads
│  └─ vercel.json            Redirects, SPA rewrite, security headers
├─ backend/
│  ├─ VedanshSoftware.Api/   ASP.NET Core Web API, .NET 10 since 16 Dec 2026 (≈1,650 lines of C#)
│  └─ VedanshSoftware.Api.Tests/  28 xUnit integration tests
├─ docs/                     API, database, deployment, analytics, admin provisioning, these assessment docs
├─ .github/workflows/ci.yml  CI: backend build+test, frontend lint+typecheck+build
└─ *.md                      README, branding guidelines, production guides, review guide
```

`backend/VedanshSoftware.Api/publish-stopgap/` is a local build output. It is ignored by git and is not part of the repository.

## 3. Technology stack

| Layer | Technology (version from the repository) |
|---|---|
| UI | React 19.2, React Router 7.18.4, TypeScript 6.0 |
| Forms and validation | react-hook-form 7.90, Zod 4.6 |
| Charts | Recharts 3.10 (only in lazily loaded demo and admin pages) |
| Build and lint | Vite 8.3, oxlint |
| Hosting | Vercel (Git integration, auto-deploy on push to `main`) |
| API | ASP.NET Core **8.0** (`net8.0`) at assessment time; **upgraded to .NET 10 LTS (`net10.0`, packages 10.0.16) on 16 Dec 2026 (R-11)**. Controllers, JWT bearer auth |
| Data access | EF Core 8.0.11, two migration sets (SQLite and SQL Server) |
| Identity | ASP.NET Core Identity (`AdminUser`, roles `Admin` and `Staff`) |
| Email | MailKit 4.18.1 over SMTP (Gmail, app password) |
| API docs | Swashbuckle 6.9, Development environment only |
| Tests | xUnit, FluentAssertions, `WebApplicationFactory` (backend only) |

## 4. How the parts talk to each other

### 4.1 Live mode (today)

```
Visitor's browser
   │  HTTPS (Vercel CDN, static files only)
   ▼
www.vedanshsoft.com ── index.html + 1 JS bundle + 1 CSS file + lazy chunks
   │
   ├─ Demo / pricing / contact forms (MultiStepEnquiryForm)
   │     validate in the browser (Zod) → build a text message
   │     → window.open("https://wa.me/919172476575?text=…")    ← primary channel
   │     → confirmation screen offers "Send on WhatsApp", "Send by Email" (mailto:), phone
   │
   └─ tel:, mailto:, wa.me links, Google Maps link (footer and contact page)
```

* No request is made to any server of ours when an inquiry is sent. The inquiry exists only if the visitor presses **Send** in WhatsApp or in their email app (see [Functional Audit §4](VEDANSH_FUNCTIONAL_AUDIT.md#4-inquiry-journey-and-lead-capture)).
* **Update 14 Dec 2026 (R-03):** the form now also sends the inquiry to `POST /api/inquiry`, a Vercel Function in the same project (`frontend/api/inquiry.js`). It validates the details and emails a copy to the business Gmail inbox only; WhatsApp still opens without waiting for it. It is inactive until `GMAIL_APP_PASSWORD` is set, and there is still no database.
* Campaign tags (`utm_source`, `utm_medium`, `utm_campaign`) are copied from the URL into the WhatsApp message text.
* The only third-party request on page load is the **Google Fonts** stylesheet and font files (`fonts.googleapis.com`, `fonts.gstatic.com`).

### 4.2 Full mode (built, not hosted)

```
Browser ──fetch──► ASP.NET Core API (api.<domain>, not set up)
                     ├─ POST /api/enquiries                 public, rate limited, honeypot
                     ├─ GET  /api/enquiries/confirmation/{ref} public, rate limited
                     ├─ POST /api/auth/login                public, rate limited, lockout
                     ├─ GET  /api/auth/me                   JWT
                     ├─ GET/PATCH/POST /api/enquiries/...   JWT (Admin or Staff)
                     ├─ GET  /api/admin/dashboard-summary   JWT
                     ├─ GET  /api/admin/enquiries/export    JWT, Admin role only (CSV)
                     └─ GET  /api/health
                           │ EF Core (parameterized LINQ, no raw SQL anywhere)
                           ▼
                     SQL Server (prod) / SQLite (dev)
                           │
                     MailKit ──SMTP/STARTTLS──► Gmail → owner + visitor
```

* The frontend reads the API address from `VITE_API_BASE_URL` **at build time**. If it is not set, it falls back to `http://localhost:5280` (`frontend/src/lib/api.ts:1`).
* The live Content-Security-Policy has `connect-src 'self'`. That would **block** calls to a separate API domain, so it must be updated when the backend is hosted (see [Production Readiness](VEDANSH_PRODUCTION_READINESS_REPORT.md)).

## 5. Authentication and authorization (backend)

* **Login:** `POST /api/auth/login` checks the password with Identity (PBKDF2 hashing) and locks the account for 15 minutes after 5 failures. A dummy hash check keeps response times the same for unknown emails, so attackers cannot discover which accounts exist (`AuthController.cs`).
* **Token:** a JWT signed with HMAC-SHA256 and valid for 120 minutes. The secret must be at least 32 bytes or the app refuses to start (`Program.cs`). There are no refresh tokens and no way to revoke a token.
* **Client storage:** the token is stored in `localStorage` under `vss_admin_token` (`frontend/src/lib/api.ts:14`).
* **Roles:** `Admin` and `Staff` can both view and update inquiries; only `Admin` can export CSV.
* **Account creation:** there is no self-registration. The first admin is created from the `ADMIN_SEED_EMAIL`/`ADMIN_SEED_PASSWORD` environment variables on first start (`AdminSeeder.cs`, `docs/ADMIN_PROVISIONING.md`).
* **Not implemented:** password reset, password change, and user management through the API or UI.

## 6. Inquiry data model (backend)

`ContactEnquiry` holds: reference number (`VSS-yyyyMMdd-XXXXXXXXX`, 45 bits random), name, mobile, email, organization, organization type, city, product, preferred contact method, message, consent flag, source, status, assigned-to (free text), next follow-up date, created and updated timestamps. It also has a list of `EnquiryNote`s.

* **Statuses:** New, Contacted, DemoScheduled, FollowUpRequired, Qualified, Proposal, Converted, Closed.
* **Sources:** Website, ContactPage, SocietyPage, EducationPage, HomePage, Other.
* **Indexes:** unique reference number; indexes on mobile, status, product, created date, and note→inquiry.
* **Duplicate handling:** the same mobile number and product within 2 minutes returns the existing record instead of creating a new one.
* **Not stored:** UTM/campaign data, an audit trail of status changes, and a reason for closing.

## 7. Configuration and secrets

| Setting | Where it lives | Committed? |
|---|---|---|
| Company phone, email, WhatsApp, address | `frontend/src/lib/constants.ts` | Yes (public info) |
| Product names, taglines, colours, SEO text | `frontend/src/lib/products.ts` | Yes |
| `VITE_API_BASE_URL`, `VITE_ENABLE_ADMIN` | Vercel environment variables at build time; `.env.example` documents them | Only the example |
| `Jwt:Secret`, SMTP password, SQL connection string, admin seed credentials | Environment variables or `dotnet user-secrets`; `appsettings.json` holds empty placeholders | No (checked: no real secret is present in tracked files) |

Development and production are separated by: `ASPNETCORE_ENVIRONMENT` (Swagger only in Development, HSTS and strict CSP only in Production), `DatabaseProvider` (`Sqlite` vs `SqlServer`), and Vercel's Production vs Preview environments for the frontend.

## 8. Build, test and deployment

1. A push to `main` on GitHub (`mvineet725-git/vedanshsoft`) triggers:
   * **Vercel:** builds `frontend/` and deploys it to production. Today's check: the new build was live within about 10 seconds of being detected.
   * **GitHub Actions CI** (`.github/workflows/ci.yml`): backend restore, build and 28 tests; frontend `npm ci`, lint and build.
2. **Vercel publishes only what passes `npm run check`** (since 23 Dec 2026): lint, unit and API tests, type check, build and size limit. The browser tests and the tests on SQL Server run on GitHub at the same time and do not hold the release back.
3. **Rollback:** Vercel keeps earlier deployments, and any earlier one can be promoted from the Vercel dashboard. `docs/DEPLOYMENT.md` §12 covers this.
4. **The backend has no deployment pipeline**, by design, until hosting is chosen.

## 9. Architectural strengths

* **Small, readable codebase** with clear layering: controllers → `EnquiryService` → EF Core. There is no unnecessary abstraction.
* **Branding is centralized** in `products.ts` and used by pages, SEO, the per-product HTML heads and the emails.
* **Honest content by design:** testimonials stay empty until real ones exist (`data/testimonials.ts`), and every demo number is labeled "Sample data".
* **Security-minded defaults** in both tiers (see [Security Gap Analysis](VEDANSH_SECURITY_GAP_ANALYSIS.md)).
* **Static hosting** gives high availability and practically unlimited read capacity at no server cost.

## 10. Technical debt and architectural weaknesses

| # | Item | Evidence | Why it matters |
|---|---|---|---|
| A1 | Backend targets **.NET 8**, whose Microsoft support ended on **10 Nov 2026** (**fixed 16 Dec 2026: now .NET 10 LTS**) | `VedanshSoftware.Api.csproj` (`net8.0`) | It must be upgraded to .NET 10 LTS before the backend is hosted. An unsupported runtime gets no security patches. |
| A2 | **Inquiries are not recorded** by any system we control in live mode | `MultiStepEnquiryForm.tsx:170-179` | The business cannot see visitors who filled the form but never pressed Send, and has no lead history apart from WhatsApp chats. |
| A3 | **No analytics provider connected**: `track()` does nothing in production | `lib/analytics.ts` (no-op sink) | Traffic, conversion and campaign results cannot be measured. |
| A4 | SPA serves an **empty `<div id="root">`**; only `/`, `/societysphere` and `/educationsphere` have page-specific static `<head>` tags | Live HTML; `vite.config.ts` plugin | Search engines and link-preview bots that do not run JavaScript see generic metadata for the other 24 sitemap URLs. |
| A5 | Vercel deploys **without waiting for CI** (**fixed 23 Dec 2026: Vercel runs the lint, tests and build itself first**) | No deployment protection configured in the repo | A broken commit can reach production. |
| A6 | Two EF migration sets (SQLite and SQL Server) must be kept in step by hand | `Migrations/Sqlite`, `Migrations/SqlServer` | Schema drift risk on every model change. |
| A7 | **No frontend automated tests** | 0 test files under `frontend/` | Regressions in the inquiry form, the only conversion path, are only caught manually. |
| A8 | Emails are sent **inside the request**, with no retry | `EnquiryService.CreateAsync` | A slow SMTP server slows the visitor's submission, and a failed email is only logged. |
| A9 | Several root-level docs describe the earlier backend-first plan (e.g. `PRODUCTION_READINESS_REPORT.md` dated 2026-10-17; moved to `docs/archive/` on 16 Dec 2026) | File dates and contents | Readers may follow outdated instructions. |

A rewrite is **not** recommended. The stack is current (apart from A1), small and fit for purpose. Every item above can be fixed in place; see the [Roadmap](VEDANSH_FUTURE_DEVELOPMENT_ROADMAP.md).
