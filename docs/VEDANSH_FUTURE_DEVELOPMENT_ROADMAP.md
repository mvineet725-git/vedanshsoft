# Vedansh Software Services: Prioritized Implementation Roadmap

**Assessment date:** 14 December 2026 · **Code version assessed:** commit `fdb35eb`
**Part of:** [Master Technical Assessment](VEDANSH_MASTER_TECHNICAL_ASSESSMENT.md) · Covers prompt phases 15 and 16.

> **Status (14 Dec 2026):** the owner approved **R-02** (analytics) and **R-03 option A** (emailed inquiry copy). Both are built and deployed, together with the Privacy Policy part of **R-20**. Both stay switched off until the owner finishes the setup in [Production Readiness §4](VEDANSH_PRODUCTION_READINESS_REPORT.md#4-manual-actions-required-from-the-owner). On 15 Dec 2026 the owner also approved **R-04** (React Router 7.18.7, `npm audit` clean) and **R-06** (a static HTML head for all 27 sitemap pages, from `src/lib/pageMeta.ts`); both are done and live. **R-14** (shorter titles and descriptions) followed the same day, then **R-15** (self-hosted Inter font) and **R-12** (Playwright smoke tests in CI). **R-13** needs one Vercel setting by the owner (see its entry). Every other item is still a proposal and starts only after explicit approval. **23 Dec 2026:** the .NET backend that some items describe, such as **R-11**, has been replaced by the API in `frontend/server/` and removed.

**Priorities:**
* **P0:** critical; act now.
* **P1:** high; next 2–6 weeks.
* **P2:** medium; next quarter.
* **P3:** low or optional.

**Effort:** S = up to a day · M = a few days · L = 1–2 weeks · XL = more than 2 weeks. Estimates are rough; they include testing but not owner review time.

**Owner** marks actions only the business owner can do, because they need the owner's accounts or decisions.

## 1. Summary

| ID | Pri | Category | Item | Effort | Risk | Depends on |
|---|---|---|---|---|---|---|
| R-01 | **P0** | Business/Infra | Confirm the Vercel plan allows commercial use (**Owner**) | S | Low | — |
| R-02 | P1 | Business/SEO | Connect privacy-friendly analytics to the 13 existing events (**built; awaiting owner setup**) | S–M | Low | R-20 (policy text) |
| R-03 | P1 | Business/Technical | Capture every inquiry independently of WhatsApp (**option A built; awaiting owner setup**) | M | Medium | Owner decision on option |
| R-04 | P1 | Security | Upgrade React Router to ≥ 7.18.5 (**done**) | S | Low | — |
| R-05 | P1 | SEO | Submit the sitemap and request indexing in Search Console (**Owner**) | S | Low | — |
| R-06 | P1 | SEO/Performance | Pre-render page-specific HTML heads for every sitemap route (**done**) | M | Low | — |
| R-07 | P1 | Business/UI | Real product screenshots and 2 short demo videos (**done 18 Dec 2026**: 6 screens per product and the SocietySphere YouTube demos; EducationSphere has no public video yet) | M | Low | R-09; access to the products |
| R-08 | P1 | SEO/Business | Google Business Profile and consistent directory listings (**Owner**) | S | Low | — |
| R-09 | P1 | Business | Confirm every advertised feature against the real products (**Owner**) | S | Low | — |
| R-10 | P1 | Reliability | Free uptime monitoring with alerts (**done**) | S | Low | — |
| R-11 | P1* | Security/Technical | Backend: upgrade to .NET 10 LTS and patch vulnerable packages (**done**) | M | Medium | Backend hosting decision |
| R-12 | P2 | Technical | Committed end-to-end smoke tests in CI (**done**) | M | Low | — |
| R-13 | P2 | Technical | Publish only what passes the tests (**done**) | S | Low | R-12 |
| R-14 | P2 | SEO | Shorten titles and descriptions (**done**) | S | Low | R-06 (same files) |
| R-15 | P2 | Performance/Privacy | Self-host the Inter font (**done**) | S | Low | — |
| R-16 | P2 | UI/Branding | Product pages: "A Product of Vedansh Software Services" endorsement line (**closed: owner keeps "by Vedansh Software Services"**) | S | Low | Owner confirms wording |
| R-17 | P2 | Business | Online demo booking link after the form (**built; waiting for the booking link**) | S | Low | Owner calendar |
| R-18 | P2* | Security | Backend go-live hardening: forwarded headers, CSP/CORS, monitoring (**done**) | M | Medium | R-11, hosting |
| R-19 | P2* | Technical/Business | Lead model improvements: closing reason, UTM, status history, data checks (**done**) | M | Medium | R-11 |
| R-20 | P2 | Security/Privacy | Privacy Policy update: analytics, fonts, retention and deletion | S | Low | R-02, R-03, R-15 |
| R-21 | P2 | SEO | Content plan: 2 articles a month + Apartment and Tuition landing pages | M (ongoing) | Low | R-09 |
| R-22 | P2 | Business | Indicative pricing on `/pricing` (**on hold: owner chose quote-only pricing**) | S | Low | Owner pricing |
| R-23 | P2 | Security | Dependency vulnerability scans in CI (**done**) | S | Low | — |
| R-24 | P2 | Technical | Component tests for the inquiry form and branding helpers (**done**) | M | Low | — |
| R-25 | P2 | Business | WhatsApp Business, reply templates, response-time target (**Owner**) | S | Low | — |
| R-26 | P3 | UI | Home page consolidation (**deferred by the owner on 14 Dec 2026**) | M | Low | R-02 data |
| R-27 | P3 | Performance | Lazy-load Contact and Pricing pages and lower home sections (**done, form instead of pages**) | S | Low | R-12 |
| R-28 | P3 | Technical | Archive outdated root-level docs (**done**) | S | Low | — |
| R-29 | P3* | Security | Admin "change password"; shorter token lifetime (**done**) | S–M | Low | R-11 |
| R-30 | P3* | Technical | Send emails in the background with retry (**done**) | M | Medium | R-11 |
| R-31 | P3 | UI | Larger tap targets for small inline links on product pages (**done**) | S | Low | — |

\* Applies only when the backend is hosted. Becomes **blocking** for backend go-live.

## 2. Item details

### R-01: Confirm the Vercel plan (P0, Business/Infra, Owner)
* **Current state:** the site is hosted on Vercel. The plan cannot be seen from the repository.
* **Gap:** Vercel's Hobby (free) plan is meant for personal, non-commercial use. A company selling software on it risks the account being limited.
* **Evidence:** `frontend/vercel.json`; deployment behaviour; there is no plan information anywhere in the repo.
* **Recommendation:** check Vercel → Settings → Billing. If it is Hobby, move to a plan that allows commercial use (e.g. Pro), or another static host that allows commercial use.
* **Business impact:** avoids a sudden outage or suspension. **Technical impact:** none if it is the same platform.
* **Risk:** Low. **Dependencies:** none. **Effort:** S.
* **Testing:** after any plan change, check the site, the redirects and the auto-deploy on the next push.

### R-02: Connect analytics (P1, Business/SEO)
* **Current state:** `track()` does nothing in production. 13 events are already placed in the code.
* **Gap:** no visibility of visits, product interest, form starts or submissions, or campaign results.
* **Evidence:** `frontend/src/lib/analytics.ts`, `docs/ANALYTICS.md`.
* **Recommendation:**
  * Start with a cookieless provider (Vercel Web Analytics if the plan includes it; otherwise Plausible).
  * Call `setAnalyticsSink()` once at startup and adjust the CSP only as far as that provider needs.
  * Keep the rule of no personal data in events.
  * Choose GA4 (with a consent banner) only if paid Google Ads campaigns start.
* **Business impact:** every later marketing decision can be measured. **Technical impact:** small; one sink function and a CSP line.
* **Risk:** Low (a CSP mistake could block the script; tested before release). **Dependencies:** R-20 (policy wording). **Effort:** S–M.
* **Testing:** events visible in the provider for each of the 13 events; no personal data in the payloads; CSP unchanged except the provider origin; the form flow still works.

### R-03: Capture every inquiry (P1, Business/Technical)
* **Current state:** the form opens WhatsApp with a pre-filled message. An inquiry exists only if the visitor presses Send.
* **Gap:** leads are lost with no trace (desktop visitors without WhatsApp Web, pop-up blockers, distraction).
* **Evidence:** `frontend/src/components/MultiStepEnquiryForm.tsx:170-179`.
* **Options, for the owner to choose:**

| Option | How | Cost / upkeep | Pros | Cons |
|---|---|---|---|---|
| **A. Small Vercel serverless function** (recommended interim) | `POST /api/inquiry` in the same Vercel project emails the inquiry to `vedanshsoft@gmail.com` (Gmail app password stored as a Vercel secret) before WhatsApp opens. The WhatsApp flow stays the same | Within the plan's function allowance; 1 secret | Same domain, so the CSP stays `'self'`; every inquiry lands in Gmail, even if WhatsApp is never sent; small code | Not a database: search and statuses happen in Gmail or a sheet. Needs spam protection (honeypot + basic rate limit) |
| B. Host the existing backend | Steps in [Production Readiness §3](VEDANSH_PRODUCTION_READINESS_REPORT.md) | Host + managed database, monthly | Full lead management already built (dashboard, statuses, notes, CSV, emails) | Largest step; the owner has **deferred** it; needs R-11 and R-18 first |
| C. Google Sheet via Apps Script | The form posts to an Apps Script web app | Free | A spreadsheet is the lead list | Third-party endpoint in the CSP; weaker spam control; script maintenance |

* **Recommendation:** Option A now; Option B when hosting resumes. Option A's email format can match the backend's emails so the process stays the same.
* **Business impact:** recovers leads lost today and creates a lead record. **Technical impact:** introduces the first server-side code on the live site.
* **Risk:** Medium (a new secret and a new public endpoint). **Dependencies:** owner approval of the option; R-20. **Effort:** M.
* **Testing:**
  * Inquiry emails arrive for both products.
  * The WhatsApp flow is unchanged.
  * Honeypot and rate-limit behaviour work.
  * If the function fails, WhatsApp still opens.
  * No secret appears in the client bundle.

### R-04: React Router patch (P1, Security)
* **Current state:** `react-router-dom` 7.18.4. **Gap:** 2 advisories (GHSA-2rq8-3rm6-2w8f, GHSA-qhgm-jj2j-75wj), fixed in 7.18.5.
* **Evidence:** `npm audit`, 14 Dec 2026. These affect server rendering and data loading, which this site does not use, so the real exposure is low.
* **Recommendation:** upgrade the patch version and commit the lockfile.
* **Impact:** clean audit; keeps upgrades small. **Risk:** Low. **Effort:** S.
* **Testing:** build, lint, crawl of all routes, both product redirects, inquiry flow.

### R-05: Search Console (P1, SEO, Owner)
* **Current state:** verification tag present; the Search Console page was opened for the owner on 14 Dec 2026.
* **Gap:** sitemap submission and indexing requests not confirmed.
* **Recommendation:** submit `sitemap.xml`; inspect and request indexing for `/societysphere` and `/educationsphere`; check the Pages report after 1–2 weeks.
* **Effort:** S. **Testing:** the sitemap status shows "Success" and the URLs are reported as indexed.

### R-06: Pre-render HTML heads for every route (P1, SEO/Performance)
* **Current state:** static, page-specific heads exist only for `/`, `/societysphere` and `/educationsphere`.
* **Gap:** 24 sitemap URLs show the home page's metadata to bots that do not run JavaScript (Bing, WhatsApp/LinkedIn link previews); first paint waits for JavaScript.
* **Evidence:** live HTML (`<div id="root"></div>`); `vite.config.ts` `productPageHtml()`.
* **Recommendation:**
  * Generalize the existing build plugin. Read each route's title, description and OG image from one route-metadata list (the same source the `<Seo>` components use), and write `dist/<route>/index.html`.
  * Optional phase 2: also pre-render the page's main text.
* **Business impact:** correct previews when links are shared on WhatsApp; better indexing. **Technical impact:** build-time only; no runtime change.
* **Risk:** Low (the build fails loudly if a pattern is missing, as the current plugin does). **Effort:** M.
* **Testing:** `curl` each sitemap URL and check its unique `<title>`, canonical and `og:url`; Facebook Sharing Debugger on 3 URLs; no double tags after React hydrates.

### R-07: Real product visuals (P1, Business/UI)
* **Status (18 Dec 2026): done.** Each product page has a "See … in Action" gallery of 6 real screens (`frontend/public/screens/`, data in `src/data/productScreens.ts`), labelled as a fictional demo society or school with no customer data. SocietySphere screens come from the owner's English demo recording, cropped so the app's internal working name in its sidebar is not shown (renaming it in the app itself is recommended); EducationSphere screens were taken from the running app, signed in as the demo school's admin. Screens that list phone numbers or email addresses were left out. Thumbnails (720px, about 20 KB) load lazily with fixed sizes, and each opens the 1440px image. SocietySphere also links its four YouTube demos (5-minute and full, English and Hindi); they open on YouTube rather than being embedded, so the CSP is unchanged. Open: an EducationSphere walkthrough video, once one is published. Covered by the e2e test 'product pages show real screens…'.
* **Current state:** only hand-built mockups with sample data.
* **Gap:** buyers cannot see the actual software.
* **Recommendation:** 4–6 screenshots per product and one 2–3 minute walkthrough video each, recorded **with demo data only**. Embed with a lightweight "click to play" pattern so performance is unaffected. Label them as demo data.
* **Business impact:** usually the largest credibility boost for a new vendor. **Technical impact:** image and video assets; the CSP needs the video host only if one is used.
* **Risk:** Low (must never show real customer data). **Dependencies:** R-09, access to the products. **Effort:** M.
* **Testing:** page weight before and after (lazy-loaded); alt text present; no personal data visible in any frame.

### R-08: Google Business Profile and listings (P1, Owner)
* **Recommendation:** check eligibility (likely a service-area business with the address hidden); verify the profile; use the exact name, address and phone everywhere. **Effort:** S. **Testing:** the profile is live; name, address and phone match the site footer.

### R-09: Feature claim review (P1, Owner)
* **Status (18 Dec 2026): mostly done.** The owner confirmed S1–S14 and E1–E15 against the real software (see [PRODUCT_FEATURE_VERIFICATION.md](PRODUCT_FEATURE_VERIFICATION.md)). Two claims were narrowed on the Cooperative Society page: no election process (now "Committee Terms and Resolutions") and financial reports are for the committee (now "Clear Financial Reports for the Committee"). Pending: the details of E13 (coaching specifics) and the common claims C1, C3 and C4.
* **Current state:** feature lists on the product, landing and FAQ pages cannot be verified because the product code is not in this repository.
* **Recommendation:** the owner reviews each listed feature and marks it **available**, **in progress** or **not planned**. The developer then removes or relabels anything that is not available. **Effort:** S (+ S for the edits).
* **Business impact:** avoids disappointment in demos and legal exposure from claims the product cannot meet.
* **Testing:** spot-check the pages against the signed-off list.

### R-10: Uptime monitoring (P1, Reliability)
* **Status (15 Dec 2026): done.** `.github/workflows/uptime.yml` checks the home page, both product pages, the contact page, the sitemap and `/api/inquiry` every 15 minutes (3 tries each). A failure fails the run, and GitHub emails the account that owns the workflow; check GitHub → Settings → Notifications → Actions. GitHub can start scheduled runs late and pauses them after 60 days without repository activity.
* **Status (18 Dec 2026): health and performance checks added.** `.github/workflows/site-health.yml` runs `frontend/scripts/site-health.mjs` every day at 08:00 IST (and by hand from the Actions tab, or locally with `npm run health`): every sitemap page (status, title, description, canonical), redirects, security headers, TLS certificate days left, the inquiry function, and Lighthouse mobile scores and Core Web Vitals against budgets (performance 85, accessibility 95, best practices 90, SEO 95, LCP 2.5 s, CLS 0.1). CI also fails when the first-load JS or CSS grows past its budget (`npm run check:bundle`: 120 KB / 12 KB gzip). Its first run found a real layout shift (CLS 0.185 on `/societysphere`, from the font swap), fixed by preloading the Inter font.
* **Recommendation:** a free monitor checking `https://www.vedanshsoft.com/` every 5 minutes (and `/api/health` once the backend is hosted), alerting by email or SMS. **Effort:** S. **Testing:** a deliberate test alert reaches the owner.

### R-11: Backend runtime upgrade (P1*, blocking for backend go-live)
* **Status (16 Dec 2026): done.** API and tests target `net10.0`; ASP.NET Core, EF Core, Identity and the test host are 10.0.16; MailKit 4.18.2 (5.x changed the send API, so the 4.x line was kept); `Microsoft.Bcl.Cryptography` pinned to 10.0.16; test packages updated (FluentAssertions kept on 6.x, because 8.x needs a paid licence). No vulnerable packages remain and CI now fails on any. Both migration sets report no pending model changes, so the database schema is unchanged. All 28 tests pass, and the API was run locally: migrations, health, Swagger, inquiry submission and validation, login and admin authorization all behaved as before. Host it on the .NET runtime 10.0.16 or later.
* **Current state:** `net8.0` (support ended 10 Nov 2026); vulnerable transitive packages ([S-01](VEDANSH_SECURITY_GAP_ANALYSIS.md)).
* **Recommendation:** move to .NET 10 LTS; update EF Core, Identity, JwtBearer, MailKit, Swashbuckle and the test packages; re-scan until clean; regenerate nothing in the migrations unless the model changes.
* **Risk:** Medium (framework upgrade). **Effort:** M.
* **Testing:** the 28 tests; migrations on fresh SQLite and SQL Server; manual login, submit, email and export.

### R-12: End-to-end smoke tests in CI (P2, Technical)
* **Gap:** the inquiry form, the only conversion path, has no automated test.
* **Recommendation:** commit a small Playwright suite covering journeys J1–J7 and N1–N5 in the [Testing Strategy](VEDANSH_TESTING_STRATEGY.md); run it in CI against `vite preview`. **Effort:** M. **Risk:** Low.
* **Testing:** the suite fails on purpose when a field name is broken, proving it catches regressions.

### R-13: Deploy only after CI passes (P2, Technical)
* **Gap:** Vercel deploys on push regardless of CI.
* **Recommendation:** use Vercel's deployment checks tied to the GitHub CI status, or deploy from CI. **Effort:** S. **Dependencies:** R-12.
* **Testing:** a failing CI run does not reach production.
* **Status (23 Dec 2026): done.** Vercel runs `npm run check` before it publishes (`buildCommand` in `frontend/vercel.json`): lint, unit and API tests, type check, build and size limit. When a part fails, the live site keeps its current version. No setting in Vercel is needed. The browser tests and the tests on SQL Server still run on GitHub at the same time; to make a release wait for those too, require the GitHub **CI** workflow under Vercel → Project → Settings → Deployment Checks, if the plan offers it.

### R-14: Titles and descriptions (P2, SEO)
* **Gap:** 18 titles over about 60 characters and 17 descriptions over about 160 characters ([SEO-02](VEDANSH_SEO_AND_MARKETING_AUDIT.md)).
* **Recommendation:** rewrite them to put the key terms first. Product names stay exactly as approved. **Effort:** S.
* **Testing:** crawl the lengths; no duplicates.

### R-15: Self-host the Inter font (P2, Performance/Privacy)
* **Gap:** render-blocking third-party CSS; visitor IPs sent to Google ([S-06](VEDANSH_SECURITY_GAP_ANALYSIS.md), [P-02](VEDANSH_PERFORMANCE_AND_SCALABILITY_REPORT.md)).
* **Recommendation:** serve WOFF2 files from `/fonts`, `preload` the 400 and 700 weights, remove Google Fonts from `index.html` and the CSP. **Effort:** S. **Risk:** Low.
* **Testing:** visual comparison of 6 pages; no request to Google domains; CLS unchanged or better.

### R-16: Endorsement line wording (P2, UI/Branding)
* **Status (15 Dec 2026): closed.** The owner chose to keep "by Vedansh Software Services". No change.
* **Current state:** product logos show "by Vedansh Software Services" (`frontend/src/components/ProductLogo.tsx:75`); `PRODUCT_BRANDING_GUIDELINES.md` documents "SocietySphere by Vedansh Software Services".
* **Gap:** this brief requires "**A Product of Vedansh Software Services**" on both products.
* **Recommendation:** the owner confirms which wording is final. If it is the new one, change the single string in `ProductLogo.tsx`, update the branding guidelines, and add the line visibly to both product heroes. **Effort:** S.
* **Testing:** visible on both product pages at 390 px and 1366 px; no layout overflow.

### R-17: Online demo booking (P2, Business)
* **Status (15 Dec 2026): built, waiting for the link.** "Book a demo time" buttons on the inquiry confirmation screen and the contact page appear as soon as `DEMO_BOOKING_URL` in `frontend/src/lib/constants.ts` holds the owner's booking-page link. Clicks are tracked as `demo_booking_click`.
* **Recommendation:** a free booking-page link (e.g. a Google Calendar appointment schedule) shown on the confirmation screen and the contact page. **Effort:** S (needs the CSP only if embedded; prefer a plain link).
* **Testing:** the link opens; bookings reach the owner's calendar.

### R-18: Backend go-live hardening (P2*, blocking for backend go-live)
* **Status (18 Dec 2026): code done.** Forwarded headers (`ForwardedHeaders:KnownProxies` / `KnownNetworks`) so rate limits count real visitors behind a trusted proxy (tested); `/api/health` now returns 503 when the database does not answer; email failures are retried and logged, with a Critical log after the last attempt. Still to do when hosting is chosen: the host's proxy addresses, the API origin in the CSP `connect-src`, CORS, uptime monitoring of `/api/health`, and backups.
* **Scope:**
  * forwarded headers for rate limiting ([S-02](VEDANSH_SECURITY_GAP_ANALYSIS.md));
  * CSP `connect-src` and the CORS origin ([S-04](VEDANSH_SECURITY_GAP_ANALYSIS.md));
  * health monitoring and email-failure alerts ([S-03](VEDANSH_SECURITY_GAP_ANALYSIS.md));
  * database backups with a restore test.
* **Dependencies:** R-11, hosting choice. **Effort:** M.
* **Testing:** J8–J11 and N6–N10 in the Testing Strategy.

### R-19: Lead model improvements (P2*, when the backend is live)
* **Status (18 Dec 2026): done.** `DemoCompleted` status and a `ClosedReason`; UTM columns; `EnquiryStatusHistory`; mobile numbers stored as `+91…`; enum values validated; the duplicate path returns the submitter's own name. Migration `AddLeadTrackingAndEmailOutbox` for SQLite and SQL Server (existing enum values unchanged, no data deleted). The admin screen shows the campaign, the closing reason and the history.
* **Gap vs the requested workflow:**
  * no "Demo completed" or "Not interested" status;
  * UTM fields not stored;
  * no history of status changes;
  * mobile number not normalized for duplicate checks;
  * enum values not range-checked ([S-08](VEDANSH_SECURITY_GAP_ANALYSIS.md), [S-09](VEDANSH_SECURITY_GAP_ANALYSIS.md)).
* **Recommendation:**
  * add `DemoCompleted`, plus a `ClosedReason` (Not interested, Price, Timing, Chose competitor, Other) **instead of** many extra statuses;
  * add UTM columns;
  * add an `EnquiryStatusHistory` table;
  * normalize mobile numbers to `+91XXXXXXXXXX`;
  * add `[EnumDataType]` checks;
  * stop returning another person's name on the duplicate path.
  * New migrations only. **Existing enum values stay unchanged** (as required by the branding rules), and no data is deleted.
* **Risk:** Medium (schema change). **Effort:** M.
* **Testing:** migration on a copy of the data; old records still read correctly; new tests for each rule.

### R-20: Privacy Policy update (P2, Privacy)
* **Recommendation:** the policy already covers retention, the rights to correction and erasure, a Grievance Officer, Google Fonts and the DPDP Act, 2023 (sections 4, 5, 7 and 9). When R-02, R-03 or R-15 ship, update it for the analytics provider (and whether it uses cookies), the new place inquiries are kept, and the font change. Have it reviewed by a qualified person. **Effort:** S.
* **Testing:** the policy's "Last updated" date changes; the policy matches actual behaviour.

### R-21: Content and landing pages (P2, SEO)
* **Recommendation:** 2 articles a month based on real demo questions. Add "Apartment Management Software" and "Tuition Management Software" landing pages **only for capabilities confirmed in R-09**. A college page only if EducationSphere truly serves colleges. **Effort:** M, ongoing.
* **Testing:** each new page is in the sitemap and has a unique title, description and canonical, and is linked from a related page.

### R-22: Indicative pricing (P2, Owner decision)
* **Status (15 Dec 2026):** the owner approved showing indicative prices. Waiting for the actual starting prices per product; none will be invented.
* **Status (18 Dec 2026): done.** Owner-approved prices: SocietySphere from ₹10,000 per society per year, EducationSphere from ₹15,000 per institute per year, setup and training included. Shown as price cards on `/pricing` (each with an "exact quote" button that preselects the product), under the product page heroes, in the product and general FAQs and on How We Work, and as an `Offer` in each product's structured data. The "we don't publish prices" wording was removed. Single source: `startingPrice` in `src/lib/products.ts`.
* **Status (18 Dec 2026, later): withdrawn for now at the owner's request.** All prices removed from the site (pricing cards, product heroes, FAQs, How We Work, structured data, page description). The site now says pricing is quoted on each organization's requirements, with setup and training included. The price version is in commit 9b4e157 if the owner wants it back.
* **Recommendation:** if the owner decides on real starting prices, show "from ₹…" ranges on `/pricing` and the product pages. **Nothing is invented here.** **Effort:** S after the decision.

### R-23: Dependency scans in CI (P2, Security)
* **Status (15 Dec 2026): done.** CI runs `npm audit --omit=dev --audit-level=high` (fails the build) and `dotnet list package --vulnerable --include-transitive` (a warning only until R-11, because the unhosted backend still has known-vulnerable packages).
* **Recommendation:** add `npm audit --omit=dev --audit-level=high` and `dotnet list package --vulnerable` steps. Warn-only for 2 weeks, then fail the build. **Effort:** S.

### R-24: Component tests (P2, Technical)
* **Status (15 Dec 2026): done.** Vitest runs 80 unit tests in CI (`npm test`): form validation, the WhatsApp message builder, product helpers and the WhatsApp link, the inbox-copy client, page titles and descriptions (limits, uniqueness, sitemap match) and the `/api/inquiry` function with a mocked mail transport. The message builder moved to `src/lib/inquiryMessage.ts` so it can be tested directly. Browser-level form behaviour stays covered by the Playwright suite (R-12), so no separate DOM test library was added.
* **Recommendation:** Vitest + React Testing Library for the form validation and message builder, `products.ts` helpers and `whatsappLink`. **Effort:** M.

### R-25: WhatsApp operations (P2, Owner)
* **Recommendation:** WhatsApp Business on the number, with saved reply templates, a greeting and away message, labels per product, and a response-time target that can be kept. **Effort:** S.

### R-26: Home page consolidation (P3, deferred)
* Merge the 3 overlapping "why us" sections and the repeated demo links. **Revisit when R-02 shows scroll depth.**

### R-27: Lazy-load more routes (P3, Performance)
* **Status (15 Dec 2026): done, differently.** Measuring the main bundle showed Contact and Pricing add only about 4–5 KB each, while the inquiry form's libraries (zod, react-hook-form) were the largest part. The form now loads as its own chunk behind a same-size placeholder (`EnquiryFormLoader`): first-load JavaScript went from 132.5 KB to 93.3 KB compressed (−30%). A size-matched fallback font also removed the layout shift when Inter loads (home page desktop CLS 0.111 → 0.001).
* Move Contact and Pricing (and below-the-fold home sections) to lazy chunks. Measure before and after with PageSpeed Insights. **Effort:** S.

### R-28: Archive outdated docs (P3)
* **Status (16 Dec 2026): done.** The two Oct 2026 production reports, `docs/TEST_REPORT.md` and the friend review guide moved to `docs/archive/` with an "archived" note and an index; every link was updated (106 relative links checked, none broken).
* Move `PRODUCTION_READINESS_REPORT.md` and `PRODUCTION_TEST_REPORT.md` (Oct 2026, backend-first plan) to `docs/archive/` with a pointer to these assessment documents. **Effort:** S.

### R-29: Admin account hygiene (P3*)
* **Status (18 Dec 2026): done.** `POST /api/auth/change-password` and an admin "Change Password" page; tokens last 60 minutes by default.
* An authenticated "change password" endpoint and UI; token lifetime 60 minutes ([S-07](VEDANSH_SECURITY_GAP_ANALYSIS.md), [S-10](VEDANSH_SECURITY_GAP_ANALYSIS.md)). **Effort:** S–M.

### R-30: Background email sending (P3*)
* **Status (18 Dec 2026): done.** Email outbox: the inquiry is saved and answered at once; `EnquiryNotificationWorker` sends both emails in the background, retries after 1, 4, 9 and 16 minutes, records each sent email so a restart never loses or repeats one, and never re-sends to inquiries saved before the upgrade (the migration marks them as sent). Run a single API instance.
* Save the inquiry, then send emails from a background queue with retries, so SMTP delays never slow the visitor ([A8](VEDANSH_CURRENT_ARCHITECTURE.md#10-technical-debt-and-architectural-weaknesses)). **Effort:** M.

### R-31: Inline link tap targets (P3, UI)
* **Status (16 Dec 2026): done.** On touch screens (`pointer: coarse`) the product-page demo link, the product contact links and the FAQ, article and institution filter chips are now at least 40px tall; no tappable element in page content is smaller on a 390px phone. Desktop is unchanged.
* Make the small inline links on product pages at least 40 px tall on mobile (U-02 in the [Functional Audit](VEDANSH_FUNCTIONAL_AUDIT.md)). **Effort:** S.

## 3. Quick wins (under a day each, high value)

R-01 · R-04 · R-05 · R-08 · R-09 · R-10 · R-14 · R-15 · R-17 · R-25

## 4. Must-have improvements

R-01, R-02 and R-03 (measure and keep every lead), R-06 (correct pages in search and previews), R-09 (honest claims), and R-11 + R-18 before any backend goes live.

## 5. Do NOT build yet

* **Customer portal.** There are no customers using one yet.
* **CMS.** Content changes rarely; a CMS adds security and upkeep.
* **Paid CRM.** The built-in admin covers one salesperson.
* **Multi-language site.** Test one translated landing page first.
* **Chatbot or AI assistant.** A fast human WhatsApp reply converts better and cannot give wrong answers.
* **Email campaigns.** There is no opted-in list yet.
* **Case studies or testimonials.** Only with real, consenting customers.
* **SSR framework migration.** Build-time pre-rendering (R-06) gives the benefit without the cost.

## 6. Dependencies and recommended order

```
Week 1   R-01 ─ R-04 ─ R-05 ─ R-08 ─ R-09 ─ R-10 ─ R-25        (owner actions + tiny code changes)
Weeks 2-3  R-02 ──► R-20(analytics part)
           R-03 (owner picks option A/B/C) ──► R-20(storage part)
Weeks 3-4  R-06 ─► R-14            R-15 ─► R-20(fonts part)       R-16 (after wording confirmed)
Weeks 4-6  R-07 (after R-09)       R-17       R-12 ─► R-13       R-23
Quarter    R-21 (after R-09) · R-22 (owner decision) · R-24 · R-27 · R-28 · R-31
           R-26 when R-02 has ~4-8 weeks of data
Backend go-live track (whenever hosting resumes):
           R-11 ─► R-18 ─► R-19 ─► R-29 ─► R-30   (+ Production Readiness §3 checklist)
```
