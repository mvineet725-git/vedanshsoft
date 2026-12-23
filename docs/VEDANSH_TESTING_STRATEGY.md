# Vedansh Software Services: Testing and Regression Strategy

**Assessment date:** 14 December 2026
**Part of:** [Master Technical Assessment](VEDANSH_MASTER_TECHNICAL_ASSESSMENT.md) · Covers prompt phase 13.

## 1. Current test coverage

| Layer | What exists | Runs where | Result on 14 Dec 2026 |
|---|---|---|---|
| Backend integration tests | 28 xUnit tests at assessment time; **48 since 18 Dec 2026** (adds lead tracking, closing reasons and history, enum checks, change password, forwarded headers behind a proxy, database health and the email outbox). Originally 28 tests with `WebApplicationFactory` and SQLite: inquiry submission (valid, invalid, honeypot, duplicates), auth and role checks, admin inquiry management, rate limiting, health, product branding. **Update 23 Dec 2026:** removed together with the .NET backend; the API that replaced it is tested in `frontend/api-tests/`, in CI also on a real SQL Server | CI on every push, and locally | **28/28 passed** |
| Frontend type-check and lint | `tsc -b`, oxlint | CI and locally | Build passes; **7 lint warnings** (known baseline: Footer, MultiStepEnquiryForm, AuthContext ×2, validation, AdminEnquiriesPage ×2) |
| Frontend unit and component tests | **None** at assessment time. **Update 15 Dec 2026 (R-24):** 80 Vitest unit tests (validation, message builder, product helpers, inbox-copy client, page metadata, `/api/inquiry` with a mocked mail transport) | CI and locally (`npm test`) | 80 passed |
| End-to-end browser tests | **None in the repository.** Ad-hoc Playwright scripts were used for this assessment (crawl, inquiry flow, negative cases, layout checks) but were not committed. **Update 15 Dec 2026 (R-12):** `frontend/e2e/` now holds 18 Playwright tests (inquiry journeys for both products, failed inbox copy, invalid input, missing consent, core pages, redirects, 404, self-hosted font, mobile menu), run on desktop and mobile in CI on every push. **Update 23 Dec 2026:** they also cover the admin area with a pretended API, use the security headers of the live site, and fail when the browser blocks something | Manual → CI | 35 passed, 1 skipped (mobile-only test on desktop) |
| Security and dependency scans | Manual `npm audit` and `dotnet list package --vulnerable`. **Update 23 Dec 2026:** `npm audit` runs on GitHub on every push and every day | Manual | See [Security S-01, S-05](VEDANSH_SECURITY_GAP_ANALYSIS.md) |
| Performance | Manual (this assessment) | Manual | See [Performance](VEDANSH_PERFORMANCE_AND_SCALABILITY_REPORT.md) |

**Biggest gap:** the inquiry form, the website's only conversion path, has no automated test. A broken form would be noticed only when inquiries stop arriving, and with no analytics even that is hard to notice.

## 2. Target strategy (proportionate to a small team)

| Type | What to add | Priority |
|---|---|---|
| **End-to-end smoke** (most value) | A committed Playwright suite (`frontend/e2e/`) run in CI against `vite preview`, and against the Vercel preview URL if available. See §3 | **P1** |
| Component tests | Vitest + React Testing Library for `MultiStepEnquiryForm` (validation rules, message building), `products.ts` helpers (`demoCtaLabel`, `productForInterest`), and `whatsappLink` encoding | P2 |
| API | Keep the tests in `frontend/api-tests/` complete: allowed values (S-09), limits for each address (S-02), status history (S-03), and an inquiry that is saved although its email failed | With each backend change |
| Database | Run migrations against a fresh SQL Server (Docker) in CI before the backend goes live; this checks both migration sets | P2 (before go-live) |
| API contract | Swagger/OpenAPI snapshot test so frontend–backend field names cannot drift silently | P3 |
| Security | **Done:** `npm audit` is a CI step that fails on High | P2 |
| Accessibility | `@axe-core/playwright` on the 6 core pages inside the E2E suite | P2 |
| Responsive and browser | E2E smoke at 390 px and 1366 px in Chromium; a manual pass in Safari (iPhone) and Firefox before major releases | P2 |
| Performance | PageSpeed Insights check on Home and both product pages after any layout or asset change; keep the budget at JS ≤ 150 KB compressed for the first load | P3 |
| Deployment gate | **Done 23 Dec 2026 (R-13):** Vercel runs `npm run check` (lint, unit and API tests, type check, build, size limit) and publishes nothing when a part fails | P2 |

## 3. Critical customer journeys (test cases)

The same structure applies to both products. Run it for **SocietySphere** (`/societysphere`, `product=society`) and **EducationSphere** (`/educationsphere`, `product=education`).

### Live mode (today)

| # | Step | Expected result |
|---|---|---|
| J1 | Open the product page | Correct title and H1; product mark visible; the company endorsement line "by Vedansh Software Services" is visible (wording confirmed by the owner, R-16); no console errors |
| J2 | Understand the offering | Feature, audience and FAQ sections render; "Sample data" labels are present on every illustrative number |
| J3 | Click the primary demo CTA | Goes to `/contact?product=…&demo=true` with the product preselected |
| J4 | Complete the form with valid data (test data such as `test.person@example.com` only) | Review step shows the entries; Submit opens a WhatsApp URL whose text includes product, category, organization, city, name, mobile, email, requirements and campaign |
| J5 | Confirmation screen | "Almost done, {name}!" with WhatsApp, email and phone options; the mailto subject is "{Product} demo inquiry from {name}" |
| J6 | UTM tags | `?utm_source=google&utm_medium=cpc&utm_campaign=x` appear in the message text |
| J7 | Old URL | `/solutions/society-management?x=1#faq` → 308 → `/societysphere?x=1#faq` |

### Negative cases (live)

| # | Input | Expected result |
|---|---|---|
| N1 | Contact step submitted empty | "Please enter your full name.", "Mobile number is required."; no navigation |
| N2 | Mobile `12345`, email `not-an-email` | Mobile and email error messages shown |
| N3 | Consent unticked | "You must accept the privacy policy to continue."; WhatsApp **not** opened; focus moves to the checkbox |
| N4 | WhatsApp pop-up blocked | Confirmation screen still shows a working "Send on WhatsApp" button |
| N5 | Unknown URL | 404 page with `noindex` |

### Full mode (once the backend is hosted)

| # | Step | Expected result |
|---|---|---|
| J8 | Submit valid inquiry | HTTP 200 with a reference number; one row in the database; owner email and visitor email sent (or failure logged; the inquiry is still saved) |
| J9 | Admin login | JWT issued; dashboard shows the new inquiry under "New" and under the correct product and source |
| J10 | Admin follow-up | Status change, assignment, follow-up date and note are saved; detail view shows them |
| J11 | Export | Admin gets a CSV; Staff gets 403 |
| N6 | Six submissions from one IP in 10 minutes | The 6th gets 429 (test from behind the real proxy, S-02) |
| N7 | Honeypot filled | Fake success; nothing stored |
| N8 | Same mobile and product twice within 2 minutes | One stored record; the same reference number is returned |
| N9 | 11 wrong passwords | 401s, then lockout or 429; no hint about whether the account exists |
| N10 | Expired or tampered token | 401 on admin endpoints |

## 4. Regression checklist before every release

1. `npm run build` passes; `npm run lint` shows no **new** warnings.
2. `npm test` passes. CI also runs the API tests on a real SQL Server.
3. E2E smoke passes (J1–J7, N1–N5), or run it manually until it is automated.
4. After deploy:
   * live crawl or spot-check of Home, both product pages, Contact and Pricing;
   * security headers unchanged (`curl -sI`);
   * the sitemap lists any new page.
5. **Never** use real customer data or company email addresses as test data. Use `example.com` addresses and dummy numbers such as `9876543210`.
