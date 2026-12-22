# Production Launch Checklist

Use this as the final gate before announcing the site publicly. Items are
grouped by when they apply. Check off each one only when actually done —
not when it seems likely to be fine.

## Pre-Deployment

- [ ] SQL Server hosted, with the two logins and the firewall of `docs/DEPLOYMENT.md` section 1
- [ ] Domain registered/confirmed and DNS access available
- [ ] `SQLSERVER_CONNECTION` (the API login) and a **new** `JWT_SECRET` set in Vercel, Production only, marked Sensitive
- [ ] `GMAIL_APP_PASSWORD` set in Vercel, **then actually tested**: a real inquiry must send both the notification to us and the confirmation to the visitor
- [ ] Privacy Policy and Terms of Use reviewed and approved by a qualified legal professional
- [ ] `VITE_ENQUIRY_API=true` set in Vercel so inquiries are saved in the database
- [ ] `VITE_ENABLE_ADMIN=true` set in Vercel so the `/admin` dashboard is reachable (it is hidden until then)
- [ ] `npm test` passes in CI, including the API tests on SQL Server
- [ ] `npm run lint` and `npm run build` pass locally and in CI
- [ ] Retention period chosen by the business owner (`RETENTION_MONTHS`), or left off on purpose
- [ ] Database backup approach selected and configured (see `DATABASE_BACKUP_AND_RECOVERY.md`) — Azure SQL automated backups, or a scheduled self-managed backup job
- [ ] The database firewall accepts only Vercel's Static IPs and your own address, or the owner has accepted an open port on purpose

## Deployment

- [ ] Database backed up, then `npm run db:migrate` finished without an error, on the right server and database
- [ ] First administrator made with `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` on your own computer
- [ ] Logged in successfully with the seeded admin account
- [ ] **Changed the seeded admin password**, then **removed `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD`** from `.env.local`
- [ ] Frontend deployed (Vercel — confirm the latest commit is what's live, not a stale cached deploy)

## DNS and HTTPS Verification

- [ ] Frontend domain resolves and loads over HTTPS with no mixed-content browser warnings
- [ ] HTTPS certificate is valid (not self-signed/expired) on both domains
- [ ] HTTP requests to either domain redirect to HTTPS

## Post-Deployment Functional Verification

Run every one of these for real against the live URLs — not assumed from local testing:

- [ ] `GET https://www.vedanshsoft.com/api/health` returns `200 { "status": "healthy" }`
- [ ] Home page loads with no browser console errors
- [ ] Submit a real test inquiry for Society Management via the Contact page → receive a confirmation screen with a reference number
- [ ] Submit a real test inquiry for Education Management → receive a confirmation screen with a reference number
- [ ] Both test inquiries appear in the admin dashboard after logging in
- [ ] Update one test inquiry's status and add a note → confirm both persist after a page refresh
- [ ] Click the phone number link → confirm it opens the device's dialer with `9172476575`
- [ ] Click the email link → confirm it opens a mail client addressed to `vedanshsoft@gmail.com`
- [ ] Click the WhatsApp button → confirm it opens a chat with `+919172476575` and a pre-filled, context-correct message
- [ ] Open browser dev tools Network/Console tab and confirm **no CSP violation errors**
- [ ] Attempt to open `/admin` while logged out → confirm redirect to `/admin/login`, not the dashboard
- [ ] Attempt `GET /api/enquiries` with no auth token (e.g. via curl) → confirm `401`
- [ ] Log in as a non-Admin (`Staff`) user and attempt the CSV export → confirm `403`
- [ ] Close the two test inquiries created above and choose "Remove personal details" so they don't pollute real business reporting

## SEO / Discoverability

- [ ] `robots.txt` and `sitemap.xml` are reachable at the production domain and reference the production domain (not `localhost` or a staging URL)
- [ ] Admin routes (`/admin/*`) are excluded from the sitemap and/or marked `noindex`
- [ ] Submit the production domain and sitemap to Google Search Console
- [ ] Spot-check 3–4 page titles/meta descriptions render correctly in a search-result preview tool

## Monitoring (set up before or immediately after launch)

- [ ] `/api/health` added to `.github/workflows/uptime.yml`, and its failure emails arrive
- [ ] You know where the API logs are (Vercel > Project > Logs)
- [ ] Confirm backup job (chosen in Pre-Deployment) actually ran at least once and produced a backup file/snapshot

## Rollback Readiness

- [ ] Confirmed how to roll back the website and API (Vercel: Instant Rollback to a previous deployment)
- [ ] Confirmed the most recent pre-launch database backup exists and its restore procedure is documented (`DATABASE_BACKUP_AND_RECOVERY.md`) — used only as a last resort, since restoring loses any inquiries submitted after that backup

## Final Sign-off

- [ ] All items above are checked
- [ ] The database go-live checklist in `docs/VEDANSH_PRODUCTION_READINESS_REPORT.md` (§3) is complete, or each open item is explicitly accepted as a known, documented limitation by the business owner
- [ ] Launch decision recorded: ________________ (date / who approved)
