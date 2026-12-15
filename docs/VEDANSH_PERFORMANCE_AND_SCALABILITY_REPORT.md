# Vedansh Software Services: Performance and Scalability Report

**Assessment date:** 14 December 2026 · **Code version assessed:** commit `fdb35eb`
**Part of:** [Master Technical Assessment](VEDANSH_MASTER_TECHNICAL_ASSESSMENT.md) · Covers prompt phase 9.

## 1. What was measured, and how far to trust it

* **Tool:** headless Chrome (Playwright) against the **live** site, with the cache disabled. Each figure is the **median of 3 runs**.
* **Profiles:**
  * **Desktop:** unthrottled, 1366 px.
  * **Mobile:** 390 px, network throttled to 1.6 Mbps down / 150 ms latency, CPU slowed 4×.
* **Network caveat:** all runs came from one office network. The same cached HTML file, fetched 6 times with `curl`, took between **0.34 s and 2.43 s** to start arriving, even though Vercel reported a cache HIT each time. That variation comes from the network path, not from the site.
* Treat absolute timings as **indicative only**. Confirm them with Google PageSpeed Insights, and with real-visitor data once traffic grows. Page weight, request counts and layout shift do not depend on the network and are reliable.

## 2. Results

| Profile | Page | Server response | First paint | Largest paint | Layout shift (CLS) | Transfer | Requests |
|---|---|---|---|---|---|---|---|
| Desktop | `/` | 369 ms | 2.24 s | 2.24 s | 0.099 | 164 KB | 6 |
| Desktop | `/societysphere` | 321 ms | 2.84 s | 2.84 s | 0.018 | 164 KB | 6 |
| Desktop | `/educationsphere` | 3,337 ms* | 6.74 s* | 6.74 s* | 0.000 | 164 KB | 6 |
| Desktop | `/pricing` | 1,597 ms* | 5.91 s* | 5.91 s* | 0.006 | 164 KB | 6 |
| Mobile (throttled) | `/` | 1,710 ms | 6.67 s | 6.67 s | 0.000 | 164 KB | 6 |
| Mobile (throttled) | `/societysphere` | 451 ms | 4.56 s | 4.56 s | 0.000 | 164 KB | 6 |
| Mobile (throttled) | `/educationsphere` | 2,130 ms | 5.81 s | 5.81 s | 0.013 | 164 KB | 6 |
| Mobile (throttled) | `/pricing` | 2,496 ms | 5.71 s | 5.71 s | 0.000 | 164 KB | 6 |

\* These runs were dominated by slow responses on the test network (see §1).

**Bundle sizes** (production build):

| Asset | Raw | Compressed (sent) | Loaded |
|---|---|---|---|
| Main JavaScript (`index-*.js`) | 443 KB | 134 KB | Every page |
| Main CSS | 52 KB | — | Every page |
| Charts chunk (Recharts) | 323 KB | ~96 KB gzip | Only on demo and admin pages (lazy) |
| OG images | ~255–265 KB each | — | Only by social-preview bots |

## 3. Interpretation

**What is good**
* The whole page is **164 KB in 6 requests**. That is light for a modern website, and HTML, JavaScript and CSS are compressed and served from Vercel's CDN.
* **Update 15 Dec 2026:** a size-matched fallback font removed the shift when Inter loads; measured CLS is now at most 0.003 on Home, Contact, Pricing and SocietySphere (desktop and throttled mobile).
* **Layout stability is good**: CLS is 0.00–0.02 on most pages (0.1 is the "good" threshold). The home page on desktop measured 0.099, just inside the limit. It is probably caused by the web font swapping in; worth watching.
* Heavy chart code is correctly split out and loaded only where it is needed.
* There are no images on the critical path apart from small inline SVGs.

**What limits speed (structural causes, independent of the network)**

| ID | Bottleneck | Evidence | Impact |
|---|---|---|---|
| P-01 | **Nothing is shown until JavaScript downloads and runs.** The HTML has an empty `<div id="root">` | Live HTML | On a slow phone the visitor sees a blank page while 134 KB of JavaScript downloads and parses. First paint and largest paint are the same moment (see table) |
| P-02 | **Fixed 15 Dec 2026 (R-15).** **Render-blocking third-party font CSS** from `fonts.googleapis.com`, then font files from `fonts.gstatic.com` | `index.html:9-11` | Extra DNS, TLS and round trips to another domain before text renders |
| P-03 | **Addressed 15 Dec 2026 (R-27):** the inquiry form and its libraries now load as a separate chunk; first-load JavaScript fell from 132.5 KB to 93.3 KB compressed. Six pages are bundled into the main JavaScript (Home, Products, SocietySphere, EducationSphere, Contact, Pricing) | `App.tsx:6-11` | Every visitor downloads code for pages they may not open. It is a reasonable trade-off today; it becomes worth changing as pages grow |

## 4. Recommendations, in priority order

1. **Critical bottlenecks:** none. The site is light, and none of the measured problems blocks use.
2. **High impact:**
   * **Pre-render the HTML for each route at build time** (the same work as SEO-01). Visitors see text before the JavaScript finishes, which mainly helps slower phones, and SEO and link previews improve at the same time.
   * **Self-host the Inter font** (download the 400–800 weights, serve them from `/fonts`, and `preload` the main one). This removes 2 third-party connections and the render-blocking stylesheet, and it also fixes privacy finding S-06.
3. **Medium impact:** lazy-load the Contact and Pricing pages and the lower home-page sections. Measure before and after with PageSpeed Insights.
4. **Optional:** convert the OG PNGs to optimized JPEGs (only bots download them; this is low value).

Do not add a framework, SSR server or edge functions just for speed. The static setup is the right one for this site.

## 5. Scalability and readiness for more traffic

| Concern | Today | Assessment |
|---|---|---|
| Website traffic | Static files on Vercel's CDN | **Strong.** It can absorb large traffic spikes with no server to scale. The cost depends on the Vercel plan's bandwidth allowance; check the plan (see [Production Readiness](VEDANSH_PRODUCTION_READINESS_REPORT.md), R-01) |
| Inquiry volume | Each inquiry is a WhatsApp chat on one number | **The human workflow is the bottleneck**, not the technology. Without a stored list of inquiries, sorting and follow-up become hard at dozens of inquiries per week |
| Backend (when hosted) | A single ASP.NET instance with EF Core; indexed queries; page size capped at 100; DB migrations run at startup | Suitable for this workload on the smallest hosting tier. Watch for: dashboard summary runs 8 separate `COUNT`/`GROUP BY` queries (fine up to tens of thousands of rows); search uses `LIKE '%term%'` (full scans, fine at this scale); email is sent inside the request (move it to a background task if SMTP latency is noticeable) |
| Database connections | EF Core default pooling | Fine for a single instance |
| Concurrent requests | Rate limits: 5 inquiries per IP per 10 min, 10 logins per IP per 15 min | Correct only once forwarded headers are configured (S-02) |

**Database query efficiency** could not be measured with real data because no production database exists. The query shapes in `EnquiryService.cs` were reviewed: every filter column used for equality has an index, and search text is trimmed. No N+1 query pattern was found; the inquiry detail loads its notes with a single `Include`.
