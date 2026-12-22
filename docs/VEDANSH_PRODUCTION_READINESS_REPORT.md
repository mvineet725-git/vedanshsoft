# Vedansh Software Services: Production and Domain Readiness Report

**Assessment date:** 14 December 2026 · **Code version assessed:** commit `fdb35eb`
**Part of:** [Master Technical Assessment](VEDANSH_MASTER_TECHNICAL_ASSESSMENT.md) · Covers prompt phases 10 and 12.

This report **replaces** the root-level `PRODUCTION_READINESS_REPORT.md` (dated 17 Oct 2026, now in `docs/archive/`). That one was written when the plan was to launch with the backend. The site has since gone live in frontend-only mode.

No DNS, hosting, environment variable or production setting was changed during this assessment.

## 1. Domain and hosting (live checks)

| Item | Result | Evidence |
|---|---|---|
| Domain resolves; HTTPS certificate valid | ✅ | All requests succeeded over TLS |
| HTTP → HTTPS | ✅ | `http://www…` → 308 → `https://www…` |
| Bare domain → www (the canonical host) | ✅ | `https://vedanshsoft.com` → 308 → `https://www.vedanshsoft.com` |
| HSTS | ✅ | `max-age=63072000` |
| Security headers | ✅ | CSP, X-Frame-Options, nosniff, Referrer-Policy and Permissions-Policy present on every page |
| Error page | ✅ | Branded 404 with `noindex` (HTTP status 200; see SEO §1) |
| Redirects for renamed product pages | ✅ | 308, query string kept |
| Caching | ✅ | HTML `max-age=0, must-revalidate` (new deploys show at once); hashed assets cached long-term by Vercel |
| Deploy pipeline | ✅ with a caveat | Auto-deploy on push to `main`; the new build was live within about 10 s of detection. **CI does not gate the deploy** (A5) |
| Rollback | ✅ | Vercel keeps earlier deployments; promote one from the dashboard (`docs/DEPLOYMENT.md` §12) |
| **Hosting plan suitability** | ⚠️ **Needs owner check (R-01)** | Not visible from the repository. Vercel's **Hobby (free) plan is meant for personal, non-commercial use**. A company website selling software should be on a plan that allows commercial use (e.g. Vercel Pro) to avoid the account being limited. Check under Vercel → Settings → Billing |
| DNS records | Not assessed | No DNS changes were made or needed. Keep the records Vercel requested; do not change them without Vercel's instructions |

## 2. Reliability, backup and disaster recovery (live mode)

| Risk | Likelihood | Impact | Current mitigation | Gap / action |
|---|---|---|---|---|
| Vercel outage | Low | Site down | Vercel's own redundancy | Add a free uptime monitor with email/SMS alert (R-10) |
| A bad deploy breaks the site or the form | Medium (no frontend tests; CI does not gate deploys) | **Leads lost until noticed** | Manual checks | E2E smoke test in CI (R-12); gate deploys on CI (R-13); Vercel instant rollback |
| Visitor never presses Send in WhatsApp | **High** (structural) | Lead lost, invisible | Confirmation screen offers WhatsApp, email and phone. **Update 14 Dec 2026:** every submission is also emailed to the inbox (R-03), active once `GMAIL_APP_PASSWORD` is set | Finish the R-03 setup (§4, item 8) |
| WhatsApp number lost, banned or changed | Low | All inquiry contact cut | Email and phone fallbacks shown | Use **WhatsApp Business** on the number; keep chat backups on; keep the number in one constant (`constants.ts`) so a change is one edit |
| Gmail account locked | Low | Email channel down | — | 2-step verification and recovery options on `vedanshsoft@gmail.com` |
| Source code loss | Very low | Rebuild impossible | Git on GitHub, plus a local clone | Keep 2-factor auth on the GitHub account (`mvineet725-git`) |
| Domain expiry | Low | Site and email links dead | — | Turn on auto-renew at the registrar and note the expiry date |

**Backup:** the live site has **no data to back up**. It is fully rebuilt from Git.

## 3. Database go-live readiness

The API was rebuilt in Node.js on 22 Dec 2026 and is deployed with the website. It starts working when
the database is connected.

| # | Requirement | Status | Reference |
|---|---|---|---|
| 1 | API runs on Vercel and passes its tests on SQL Server in CI | Code ready (22 Dec 2026); confirm with the first CI run and deployment | `docs/API.md` |
| 2 | SQL Server hosted, with automatic backups and **one test restore** before launch | ❌ owner | `DATABASE_BACKUP_AND_RECOVERY.md` |
| 3 | Vercel can reach it: Static IPs with a firewall, or an open port accepted on purpose | ❌ owner | `docs/DEPLOYMENT.md` section 1 |
| 4 | Tables and the first administrator made with `npm run db:migrate` | ❌ | `docs/DEPLOYMENT.md` section 2 |
| 5 | `SQLSERVER_CONNECTION`, `JWT_SECRET` and a working `GMAIL_APP_PASSWORD` in Vercel | ❌ owner | `PRODUCTION_ENVIRONMENT_VARIABLES.md` |
| 6 | Then `VITE_ENQUIRY_API=true` and `VITE_ENABLE_ADMIN=true`; the Privacy Policy text changes with the first one | ❌ | `docs/DEPLOYMENT.md` section 3 |
| 7 | `/api/health` added to the uptime check | ❌ after 5 | `docs/DEPLOYMENT.md` section 6 |
| 8 | Domain email (`@vedanshsoft.com`) | Not configured. **Keep Gmail until a mailbox is set up and tested** (owner instruction) | - |

## 4. Manual actions required from the owner

1. **Check the Vercel plan** allows commercial use (R-01).
2. **Search Console:** submit `sitemap.xml`; request indexing of `/societysphere` and `/educationsphere`.
3. **Google Business Profile** and directory listings (SEO-05).
4. **Refresh link previews** for links shared before the rebrand (Facebook Sharing Debugger).
5. **Domain auto-renew** at the registrar; **2-factor authentication** on Vercel, GitHub and Gmail.
6. **WhatsApp Business** on +91 91724 76575, with chat backup enabled.
7. **Confirm the product features** listed on both product pages (R-09).
8. **Switch on the emailed inquiry copy and analytics (R-02, R-03):**
   1. In the Google account `vedanshsoft@gmail.com`: turn on 2-Step Verification, then create an **App password** (Security → App passwords).
   2. In Vercel → Project → Settings → Environment Variables (Production): add `GMAIL_APP_PASSWORD` with that app password, marked **Sensitive**. Do not paste it anywhere else.
   3. In Vercel → Project → **Analytics**: enable Web Analytics. Then add the environment variable `VITE_ENABLE_ANALYTICS` = `true` (Production).
   4. **Redeploy** the latest production deployment so both settings take effect.
   5. Send one test inquiry from the live site and check that the email arrives in the **Inbox** (not only in Sent), and that page views appear in the Analytics tab.

## 5. Verdict

* **Marketing website: production-ready.** It is secure, stable, fast enough, correctly configured on the official domain, and every journey was tested.
* **Business operations: ready with limitations.** Leads can be lost and nothing is measured (R-02, R-03).
* **Saved inquiries and admin area: waiting for the database.** See §3.
