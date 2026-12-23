# Vedansh Software Services: Security and Privacy Gap Analysis

**Assessment date:** 14 December 2026 · **Code version assessed:** commit `fdb35eb`
**Part of:** [Master Technical Assessment](VEDANSH_MASTER_TECHNICAL_ASSESSMENT.md) · Covers prompt phase 8.

> **Correction (14 Dec 2026):** the first version of this document said the Privacy Policy did not mention Google Fonts, a retention rule or deletion rights. That was wrong. The policy already names Google Fonts (section 4), keeps inquiry data only as long as needed (section 5), lists the rights to correction and erasure (section 7), names a Grievance Officer (section 9) and cites the DPDP Act, 2023. The original text search was line-based and missed sentences that wrap across lines. S-06 and the privacy table below are corrected.

> **Update (23 Dec 2026):** all ten findings are fixed or settled; each one says how. The API was rebuilt in Node.js on 22 Dec 2026 and runs in the same Vercel project as the website. "Backend" below means the earlier .NET version, which was never hosted and was removed on 23 Dec 2026.

## Scope and method

* **Live site:** reviewed HTTP response headers, redirects and third-party requests. **No penetration testing or attack traffic** was sent to production.
* **Code:** read every backend source file (≈1,650 lines), the frontend's API, auth, analytics and form code, `vercel.json` and the CI workflow.
* **Searched the tracked files** for raw SQL, `dangerouslySetInnerHTML` and secret-like strings.
* **Dependencies:** `npm audit` (frontend) and `dotnet list package --vulnerable --include-transitive` (backend), run on 14 Dec 2026.
* **Backend tests:** 28/28 passed, including the auth, authorization and rate-limiting tests.

**Important context:** the backend is **not hosted**. Backend findings describe what must be fixed **before it goes live**; they are not risks to the current website. This analysis does not claim the application is completely secure.

## Summary

| Severity | Live website | Backend (before go-live) |
|---|---|---|
| Critical | 0 | 0 |
| High | 0 | 1 (S-01) |
| Medium | 0 | 3 (S-02, S-03, S-04) |
| Low | 2 (S-05, S-06) | 4 (S-07 to S-10) |
| Informational | 3 | 2 |

## Controls already in place (verified)

| Area | Control | Evidence |
|---|---|---|
| Transport | HTTPS only; HSTS `max-age=63072000` (2 years); HTTP and the bare domain redirect with 308 to `https://www` | Live headers |
| Browser hardening | CSP `default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'` (no inline scripts, inline styles or plug-ins allowed; the browser tests run with it), `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` | Live headers, `vercel.json` |
| XSS | No `dangerouslySetInnerHTML` anywhere; React escapes output; structured data serialized with `JSON.stringify` | Code search: 0 hits |
| SQL injection | EF Core LINQ only, **no raw SQL** (`FromSqlRaw`, `ExecuteSqlRaw`, `SqlCommand`: 0 hits outside migrations) | Code search |
| Passwords | ASP.NET Identity hashing; minimum 10 characters with upper case, digit and symbol; lockout after 5 failures for 15 minutes | `Program.cs` |
| Login | Rate limit of 10 per IP per 15 minutes; same response timing for unknown and known emails; same error message for both | `AuthController.cs` |
| JWT | Validates issuer, audience, lifetime and signature; app refuses to start with a secret under 32 bytes | `Program.cs` |
| Authorization | All admin endpoints `[Authorize]`; CSV export restricted to the `Admin` role; no self-registration | Controllers, tests |
| Public inquiry API | Server-side validation (lengths, phone pattern, email, required consent); honeypot; rate limit of 5 per IP per 10 minutes | `EnquiryDtos.cs`, `EnquiriesController.cs` |
| Data exposure | Public confirmation lookup returns only reference, date, name and product; the reference has 45 random bits | `MappingExtensions.cs`, `ReferenceNumberGenerator.cs` |
| CSV export | Formula-injection protection (cells starting with `= + - @` are neutralized) | `AdminController.cs` |
| Secrets | None committed (searched; `appsettings.json` has empty placeholders; `.env*` git-ignored); production secrets via environment variables | Code search, `.gitignore` |
| API hardening (production) | Swagger only in Development; HSTS; restrictive API CSP; CORS allow-list from configuration | `Program.cs` |
| Analytics privacy rule | `track()` documents a hard ban on personal data in events | `lib/analytics.ts` |

## Findings

Each finding lists evidence, business impact, technical impact, the fix and the regression tests needed.

### S-01: High (backend go-live blocker): .NET 8 is out of support, and some backend dependencies have known vulnerabilities

> **Fixed 16 Dec 2026 (R-11):** the API and tests target .NET 10 LTS with ASP.NET Core, EF Core and Identity 10.0.16, MailKit 4.18.2 and `Microsoft.Bcl.Cryptography` pinned to 10.0.16. `dotnet list package --vulnerable --include-transitive` reports no vulnerable packages, and CI now fails if one appears. When hosting, use the .NET runtime 10.0.16 or later (the same advisory, GHSA-jhxf-6qff-p2jg, covers runtimes up to 10.0.15).

* **Evidence:** `VedanshSoftware.Api.csproj` targets `net8.0`. Microsoft ended support for .NET 8 on 10 Nov 2026. `dotnet list package --vulnerable` reports High advisories in transitive packages: `Microsoft.Bcl.Cryptography 10.0.0`, `System.Security.Cryptography.Pkcs 10.0.0` and `SQLitePCLRaw.lib.e_sqlite3 2.1.6`. The test project also reports `System.Net.Http 4.3.0` and `System.Text.RegularExpressions 4.3.0`.
* **Business impact:** none today (the backend is not hosted). Hosting it as-is would put customer inquiry data on a runtime that no longer gets security fixes.
* **Technical impact:** no future CVE patches; vulnerable cryptography and SQLite libraries.
* **Remediation:** retarget to **.NET 10 (LTS)**; upgrade ASP.NET Core, EF Core, Identity and JwtBearer to 10.x; upgrade MailKit and the test packages; re-run `--vulnerable` until it is clean. SQLite packages are only needed for development, so keep them out of the production path if practical.
* **Regression tests:** all 28 backend tests; a manual login, inquiry submission, email send and CSV export; the EF migration applied to a fresh SQL Server database.

### S-02: Medium (go-live): rate limiting will not work correctly behind a proxy

> **Fixed 18 Dec 2026 (R-18):** forwarded headers are processed for configured trusted proxies; set `ForwardedHeaders__KnownProxies__0` / `KnownNetworks__0` for the chosen host.

* **Evidence:** every rate-limit policy groups requests by `HttpContext.Connection.RemoteIpAddress` (`Program.cs`). `UseForwardedHeaders` is not configured.
* **Business impact:** behind most hosting proxies, every visitor appears to come from the proxy's IP. Then either all visitors share one budget of **5 inquiries per 10 minutes for the whole site** (genuine leads blocked with HTTP 429), or the limits stop protecting anything.
* **Technical impact:** broken spam and brute-force protection.
* **Remediation:** configure `ForwardedHeadersOptions` with the host's known proxy or network ranges; verify the client IP is logged correctly once hosted.
* **Regression tests:** the existing `RateLimitingTests`, plus a test that sends an `X-Forwarded-For` header from a trusted proxy.

### S-03: Medium (go-live): no monitoring, alerting or audit trail

> **Fixed 22 Dec 2026:** status changes, notes, exports, user changes and every look at contact details are recorded with the user who did it. Failed emails are tried again for up to 48 hours, and a final failure is logged as Critical. The Uptime workflow emails the owner when something fails; `/api/health` is added to it once the database is connected.

* **Evidence:** logging is ASP.NET's default console logger only. There is no error monitoring, no uptime check, and no record of who changed an inquiry's status (`UpdateStatusAsync` overwrites the status; only notes record the author).
* **Business impact:** failures (database down, email failures) go unnoticed, and changes to leads cannot be traced.
* **Remediation:** the host's log stream plus a free uptime monitor for `/api/health`; an `EnquiryStatusHistory` table (who, when, from, to); alerts on repeated email failures.
* **Regression tests:** a status update writes a history row; the health check is monitored.

### S-04: Medium (go-live): CSP and CORS must be updated together with hosting

> **Settled 22 Dec 2026:** the API has the same address as the website, so `connect-src 'self'` is right and no other website gets access.

* **Evidence:** the live CSP has `connect-src 'self'`, so browser calls to `https://api.<domain>` would be blocked. CORS in `appsettings.json` only allows `http://localhost:5275`.
* **Impact:** the admin area and API submissions fail on day one if this is forgotten. A "quick fix" of loosening the CSP to `*` would weaken protection.
* **Remediation:** add exactly the API origin to `connect-src`; set `Cors__AllowedOrigins__0=https://www.vedanshsoft.com`.
* **Regression tests:** a submission from the production site; the browser console shows no CSP violations; requests from other origins are rejected.

### S-05: Low (live): React Router advisories

> **Fixed 15 Dec 2026 (R-04):** upgraded to 7.18.7; `npm audit` reports 0 vulnerabilities.

* **Evidence:** `npm audit` reports 2 High advisories for `react-router`/`react-router-dom` 7.18.4 (GHSA-2rq8-3rm6-2w8f, GHSA-qhgm-jj2j-75wj). They are fixed in 7.18.5.
* **Exploitability for this site:** both advisories affect **server-side rendering and React Router's server data loading**. This site uses neither; it is a client-side app on static hosting. The rating is Low for this site even though npm rates them High.
* **Remediation:** upgrade to ≥ 7.18.5. It is a patch release with no code changes expected.
* **Regression tests:** build; crawl all routes; check the redirects and the inquiry flow.

### S-06: Low (live): third-party font requests

> **Fixed 15 Dec 2026 (R-15):** Inter is now served from the site itself; Google Fonts was removed from the page, the CSP and the Privacy Policy.

* **Evidence:** every page loads the Inter font from `fonts.googleapis.com` and `fonts.gstatic.com`, so each visitor's IP address and browser details go to Google. The Privacy Policy already lists Google Fonts among the services the website relies on (section 4), so this is disclosed; the remaining issue is avoidable data sharing and a render-blocking request.
* **Remediation:** self-host the Inter font files (this also removes a render-blocking third-party request; see [Performance](VEDANSH_PERFORMANCE_AND_SCALABILITY_REPORT.md)), then remove Google Fonts from the policy's list of services.

### S-07: Low (go-live): admin token stored in `localStorage`, with no revocation

> **Settled 22 Dec 2026:** a session lasts 60 minutes. It ends at once with Sign Out, a changed or reset password, or when an administrator disables the user, also for a copy of its token. An HttpOnly cookie would hide the token from scripts, but it would need its own protection against requests from other websites, and Sign Out could not remove it without a connection.

* **Evidence:** `frontend/src/lib/api.ts:14-33`; 120-minute JWT; no refresh or logout-everywhere.
* **Impact:** if an XSS flaw were ever introduced, the token could be stolen. Today this is mitigated by the strict `script-src 'self'` CSP and the absence of HTML injection points.
* **Remediation (when the admin goes live):** keep the strict CSP; consider shorter tokens (e.g. 30–60 minutes). Move to an httpOnly cookie only if the admin user base grows.

### S-08: Low (go-live): duplicate-submission path returns the earlier submitter's name

> **Fixed 22 Dec 2026:** the public confirmation holds the reference, date and product, and no name. A repeated submission is recognized by a random key from the form instead of the phone number.

* **Evidence:** `EnquiriesController.Create` returns the existing record's confirmation (including `FullName`) when the same mobile number and product were submitted in the last 2 minutes.
* **Impact:** someone who knows a person's mobile number and submits within that 2-minute window sees that person's name. The practical risk is very small.
* **Remediation:** return the reference number with a generic name, or the submitter's own name.

### S-09: Low (go-live): enum values are not range-checked

> **Fixed 18 Dec 2026 (R-19):** `[EnumDataType]` on every enum in the request DTOs; unknown values return 400 (tested).

* **Evidence:** `ProductInterestedIn`, `EnquirySource`, `PreferredContactMethod` and `Status` accept any integer from JSON. No `[EnumDataType]` attribute or `Enum.IsDefined` check is used.
* **Impact:** bad data (e.g. product `99`) can be stored and later break reporting labels.
* **Remediation:** add `[EnumDataType(typeof(...))]` to the DTO properties, with tests.

### S-10: Low (go-live): no password reset or password change

> **Fixed 22 Dec 2026:** users change their own password, and an administrator resets one that was forgotten. `docs/ADMIN_PROVISIONING.md` says what to do when the only administrator forgets theirs.

* **Evidence:** no such endpoints; admins are created by environment variables or a script (`docs/ADMIN_PROVISIONING.md`).
* **Impact:** a forgotten password needs developer access to the database or the host.
* **Remediation:** a minimal authenticated "change password" endpoint first; an email-based reset only if there are several staff users.

### Informational

* **I-01:** Vercel adds `Access-Control-Allow-Origin: *` to static files. This is harmless for public static content.
* **I-02:** `/api/*` on the website domain returned the single-page app's HTML with status 200 (catch-all rewrite). **Fixed 23 Dec 2026:** an address below `/api/` or `/assets/` that does not exist gives 404.
* **I-03:** the admin seed password exists only as an environment variable, and the docs say to remove it after first start. Follow this at go-live.
* **I-04:** the .NET backend logged failed login emails and honeypot IPs. **Fixed 22 Dec 2026:** the logs of the API hold reference numbers and user ids, never names, emails or numbers.
* **I-05:** `docs/ADMIN_PROVISIONING.md` contained an example password. **Fixed 22 Dec 2026:** it is gone.

## Independent review of 23 Dec 2026

A reviewer who had not written the code tried to get in, to read data and to disturb the service: the roles on all 21 API routes, sessions, SQL, HTML and links, email headers, client addresses, requests from other websites, personal data in answers and logs, the build and its workflows, the packages and the Git history. Nothing let an outsider in. These points were fixed before the API goes live:

| Point | Now |
|---|---|
| Inquiries with refused email addresses could hold back the emails to the owner | Each inquiry counts once, a refused address is not tried again, and one email tells the owner when too many inquiries come in |
| Guessing from many places could keep an account out of new places for a day | A sign-in from a known place or a password reset lifts that |
| An administrator knew the first password of everyone they added | It works for 7 days and only to choose another one, and it stops when an administrator is disabled |
| With some import settings, a spreadsheet could still run a visitor's text in the export as a formula | Every value is in quotes, and such a text starts with an apostrophe |
| A search far after the last page gave a number of matches that was not counted as seen | It gives the last page, which is counted |
| Administrators could reset their own account by its id in capital letters | An id only works exactly as it is stored |
| One mailbox could get several confirmations a day through other spellings of its address | All spellings count as one |
| The published website contained the code of the admin pages | It is only there when the admin area is switched on |
| Easy passwords, such as the company name with a digit, were accepted | They are refused |
| The time of an answer could show that an account from the .NET backend exists | Every sign-in takes the same work |

## Privacy and data protection

| Topic | Current state | Gap |
|---|---|---|
| Data collected (live) | None stored by the site; the visitor chooses to send their details to WhatsApp or email. **Update 14 Dec 2026:** the form now also emails a copy to the business Gmail inbox through `/api/inquiry` (no database), once `GMAIL_APP_PASSWORD` is set | The Privacy Policy (section 4) now describes the emailed copy; third-party terms (WhatsApp, email provider) still apply |
| Consent | A required consent checkbox, enforced in the browser and in the backend DTO | — |
| Cookies and analytics | None at assessment time. **Update 14 Dec 2026:** Vercel Web Analytics (no cookies) is wired in behind the `VITE_ENABLE_ANALYTICS` flag, and the policy (section 1) describes it | A consent banner is needed only if a cookie-based tool such as GA4 is ever chosen |
| Retention and deletion | The policy keeps inquiry data only as long as it is needed and deletes it when no longer needed or when consent is withdrawn (section 5); it lists the rights to correction and erasure (section 7) and names a Grievance Officer (section 9). The backend has no delete endpoint | No fixed retention period is stated; consider one (e.g. 24 months for unconverted leads). When the backend stores inquiries, add a way to delete one on request. Have the policy reviewed by a qualified person for the DPDP Act, 2023, which it already cites |
| Personal data in analytics | Banned by an explicit rule in `analytics.ts` | Keep this rule when wiring a provider |

## Regression testing for any security change

Run each of these and confirm it passes:
1. `npm test`, which includes sign-in, roles and limits. CI also runs it on a real SQL Server.
2. Frontend `npm run build` and `npm run lint` (current baseline: 7 warnings).
3. Live header check: CSP, HSTS, X-Frame-Options and nosniff are unchanged.
4. Live crawl of all 29 pages: 0 JavaScript errors.
5. Inquiry flow, positive and negative cases ([Testing Strategy](VEDANSH_TESTING_STRATEGY.md)).
