# Vedansh Software Services: SEO, Analytics and Marketing Audit

**Assessment date:** 14 December 2026 · **Code version assessed:** commit `fdb35eb`
**Part of:** [Master Technical Assessment](VEDANSH_MASTER_TECHNICAL_ASSESSMENT.md) · Covers prompt phases 5 and 6.

All checks were run against `https://www.vedanshsoft.com`. Rankings and traffic cannot be guaranteed. This document covers readiness and opportunities, not predictions.

## 1. Technical SEO checklist (live results)

| Item | Status | Evidence / note |
|---|---|---|
| HTTPS, single canonical host | ✅ | `http://vedanshsoft.com` → `https://vedanshsoft.com` → `https://www.vedanshsoft.com` (two 308 hops; one hop would be slightly cleaner, but this is not a problem) |
| `robots.txt` | ✅ | Allows all, disallows `/admin`, points to the sitemap |
| `sitemap.xml` | ✅ | 27 URLs; matches the live routes, including the new product URLs |
| Canonical tag | ✅ | Exactly one per page, pointing to the clean URL (crawl of 29 pages) |
| Unique titles and descriptions | ✅ | No duplicates except the two pages that show "Page not found" |
| One H1 per page | ✅ | All 29 pages |
| Image alt text | ✅ | 0 images without `alt` |
| Structured data | ✅ | `Organization` (home, with address and both products as `Brand`), `SoftwareApplication` (both product pages), `Article` (8 articles) |
| Open Graph and Twitter cards | ✅ | Product-specific 1200×630 images for the home page and both product pages |
| 404 handling | ⚠️ | Unknown URLs return status 200 with a `noindex` 404 page (a "soft 404"). This is acceptable; Search Console may list them as "soft 404", which is harmless |
| Old URLs | ✅ | 308 permanent redirects keep the query string |
| Mobile friendliness | ✅ | Responsive layout from 390 px to 1440 px verified |
| Google site verification tag | ✅ | Present in `index.html` |
| **Search Console sitemap submission and indexing** | ⚠️ **Owner action** | The Search Console page was opened for the owner on 14 Dec 2026. Submission is not yet confirmed |

## 2. Findings

### SEO-01: High: page-specific metadata only exists after JavaScript runs (except 3 pages)

> **Fixed 15 Dec 2026 (R-06):** every sitemap page now has its own static title, description, canonical and preview image, generated from `frontend/src/lib/pageMeta.ts`.

* **Evidence:** the served HTML for every route is the same `index.html` with an empty `<div id="root">`. A build plugin (`vite.config.ts`) writes product-specific heads for `/societysphere` and `/educationsphere` only. All other routes get their title, description, canonical and OG tags from React after the JavaScript loads.
* **Impact:**
  * **Google** renders JavaScript, so it does see the correct tags, but indexing of client-rendered pages can be slower.
  * **Bing and other search engines**, plus **WhatsApp, LinkedIn and Facebook link previews**, often do not run JavaScript. They see the home page's title and image for `/pricing`, the audience landing pages and all 8 articles.
  * When someone shares an article link on WhatsApp, the home page preview appears instead of the article's.
* **Recommendation:** extend the existing `productPageHtml()` build plugin so it writes a static HTML head (title, description, canonical, OG and Twitter tags) for **every route in the sitemap**. Optionally include the page's main text too (pre-rendering). This needs no new runtime infrastructure and no new paid service.

### SEO-02: Medium: many titles and descriptions are longer than Google displays

> **Fixed 15 Dec 2026 (R-14):** all 27 pages now have titles of at most 60 characters and descriptions of at most 155, edited in `frontend/src/lib/pageMeta.ts`, `products.ts` and the article data.

* **Evidence (live lengths):**
  * **18 titles** over about 60 characters: Home 79, Products 73, SocietySphere 79, **EducationSphere 98**, Cooperative 90, School 73, Coaching 81, both demo pages 75–77, How We Work 62, and all 8 articles (70–86).
  * **17 descriptions** over about 160 characters: Home 203, Products 202, SocietySphere 200, Contact 192, School 191, EducationSphere 189, … and one article at 161.
* **Impact:** Google truncates them in search results; the end of the title ("| Vedansh Software Services") is usually what gets cut.
* **Recommendation:**
  * Keep the most important words first and aim for 50–60 characters, e.g. "EducationSphere: School & Coaching Management Software".
  * Use a shorter brand suffix on long titles, or drop it.
  * Keep descriptions to 140–155 characters.

### SEO-03: Medium: keyword coverage gaps for the approved keyword list

| Keyword opportunity | Best existing page | Gap |
|---|---|---|
| Society Management Software | `/societysphere` (title contains "Housing Society Management Software") | — |
| Housing Society Management System | `/societysphere`, articles | Covered in the text |
| Co-operative Housing Society Software | `/solutions/cooperative-housing-society-software` | — |
| **Apartment Management Software** | none dedicated | Mentioned in the text only; candidate for a landing page **if** the product suits apartment associations (it is in the target list) |
| Education Management Software | `/educationsphere` | — |
| School Management System | `/solutions/school-management-software` | — |
| Coaching Institute Management Software | `/solutions/coaching-institute-management-software` | — |
| **Tuition Management Software** | none dedicated | One article covers fee tracking for tuition classes; candidate for a landing page |
| **College Management System** | none dedicated | Only create one if EducationSphere genuinely serves colleges' needs (exams, departments, etc.). Do not create pages for capabilities the product lacks |

### SEO-04: Medium: content depth is limited

* **Current:** 8 articles (5 society, 3 education/general), all with `Article` structured data and internal links to the products.
* **Recommendation:** publish 2 articles a month, matching real questions customers ask during demos. Link each article to the matching product page and demo, and add each one to the sitemap.

### SEO-05: Medium: local and off-site presence not yet set up

* **Google Business Profile:** the company has a physical address in Nagpur (shown on the site and in the `Organization` structured data). Check eligibility under Google's guidelines; a software company that serves customers remotely is normally set up as a **service-area business** with the address hidden. This needs the owner's Google account and postcard or video verification.
* **Consistent NAP** (name, address, phone): use exactly "Vedansh Software Services", the same address and +91 91724 76575 everywhere (Google Business Profile, Justdial, IndiaMART, LinkedIn).
* **Local SEO opportunity:** the city explorer on the home page lists 20 cities. Do not create thin per-city pages. Write city-specific content only when there is something real to say (e.g. Maharashtra co-operative society rules for Nagpur and Pune).

### SEO-06: Low: Core Web Vitals not yet measurable from real visitors

Field data (Chrome UX Report) appears only once a site has enough traffic. Use PageSpeed Insights lab data meanwhile. See [Performance](VEDANSH_PERFORMANCE_AND_SCALABILITY_REPORT.md).

## 3. Analytics and conversion tracking (phase 6)

### Current state: **Critical gap**

> **Update 14 Dec 2026:** Vercel Web Analytics is now wired to the existing events (R-02) and emailed inquiry copies are built (R-03). Both switch on after the owner's setup in [Production Readiness §4](VEDANSH_PRODUCTION_READINESS_REPORT.md#4-manual-actions-required-from-the-owner). The text below describes the state at assessment time.

* No analytics provider is connected. `track()` in `frontend/src/lib/analytics.ts` does nothing in production.
* Because inquiries are not stored either (see [Functional Audit §4](VEDANSH_FUNCTIONAL_AUDIT.md#4-inquiry-journey-and-lead-capture)), **the business has no record of visits, page views, form starts or form completions.** The only record is the WhatsApp chats that arrive.

### Good news: the measurement plan is already in the code

13 events are already instrumented and fire at the right moments, waiting for a provider:

```
product_page_view, demo_cta_click, contact_cta_click, pricing_cta_click,
enquiry_form_start, enquiry_form_validation_error, enquiry_form_submitted, enquiry_form_failed,
whatsapp_click, phone_click, demo_interaction, solution_finder_completed,
requirements_checklist_submitted
```

Connecting a provider takes one `setAnalyticsSink()` call plus a CSP update. `docs/ANALYTICS.md` already describes GA4 and Plausible setup.

### Recommended metrics

| Business question | Metric | Source event or field |
|---|---|---|
| How many people visit? | Visitors, unique visitors, page views | Provider default |
| Which product interests them? | Product page views by product | `product_page_view` |
| How many try to contact us? | Form starts and form submissions, by product | `enquiry_form_start`, `enquiry_form_submitted` |
| Where do they give up? | Validation errors by step; start → submitted rate | `enquiry_form_validation_error` with `step` |
| Which channel do they use? | WhatsApp, phone and email clicks | `whatsapp_click`, `phone_click` |
| Which campaigns work? | Visits and submissions by `utm_source`, `utm_medium` and `utm_campaign` | Provider campaign reports |
| Desktop or mobile? | Device breakdown | Provider default |
| **Inquiry → customer** | Converted ÷ inquiries, by product | Only possible once inquiries are stored (backend or another capture option) |

### Provider options (no recommendation to pay before need is shown)

| Option | Cost | Cookies / consent | Fit |
|---|---|---|---|
| **Vercel Web Analytics** | Has a free allowance (check the current limits for your Vercel plan) | Cookieless | Easiest setup: same-origin, so the current CSP needs little or no change. Simple page-view and event reports |
| **Plausible** | Paid subscription | Cookieless | Privacy-first, simple, custom events |
| **Google Analytics 4** | Free | Uses cookies, so needs a consent banner | Most powerful, and integrates with Google Ads and Search Console; most setup and privacy work |

**Recommendation:** start with a cookieless option (Vercel Web Analytics if the plan allows it), wire the existing events, and update the Privacy Policy. Move to GA4 only if paid Google Ads campaigns start.

## 4. Marketing roadmap (SEO and visibility)

| Order | Action | Owner |
|---|---|---|
| 1 | Submit the sitemap in Search Console; request indexing for `/societysphere` and `/educationsphere` | Owner |
| 2 | Connect analytics and wire the existing events (R-02) | Developer |
| 3 | Pre-render heads for all routes (SEO-01) and shorten titles and descriptions (SEO-02) | Developer |
| 4 | Google Business Profile and consistent NAP listings | Owner |
| 5 | Two articles a month, based on demo questions | Owner + developer |
| 6 | Landing pages for Apartment and Tuition (and College only if the product supports it) | After the feature review (R-09) |
| 7 | Monthly review of Search Console queries, analytics events and inquiries | Owner |
