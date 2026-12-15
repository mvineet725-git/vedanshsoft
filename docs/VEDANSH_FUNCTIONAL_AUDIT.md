# Vedansh Software Services: Functional, Product and UX Audit

**Assessment date:** 14 December 2026 · **Code version assessed:** commit `fdb35eb`
**Part of:** [Master Technical Assessment](VEDANSH_MASTER_TECHNICAL_ASSESSMENT.md) · Covers prompt phases 2, 3, 4, 7 and 11.

## 1. How this was tested

| Check | Method | Result |
|---|---|---|
| Crawl of every reachable public page | Headless Chrome on the **live** site; followed every internal link from 21 start URLs | **29 pages**, 0 JavaScript errors, 0 console errors, 0 failed requests, 0 internal links landing on the 404 page |
| SEO tags per page | Same crawl: title, description, canonical, robots, H1, JSON-LD | Each page has exactly one H1 and one canonical; no duplicate titles except the two 404-type pages. See [SEO Audit](VEDANSH_SEO_AND_MARKETING_AUDIT.md) |
| Navigation at 6 widths (1024–1440 px) and the mobile menu | Live, automated | Menu fits on one row from 1100 px; hamburger menu below 1080 px opens, navigates and closes |
| Inquiry journey, both products | Live, automated; `window.open` intercepted so **nothing was sent** | Product preselected from the URL; WhatsApp text contains product, category, organization, city, name, mobile, email, requirements and campaign; email fallback subject correct; thank-you text correct |
| Negative form cases | Live, automated | Empty fields, an invalid mobile (`12345`), an invalid email and a missing consent were all rejected with clear messages; nothing opened; focus moved to the first invalid field |
| Old URLs | Live | `/solutions/society-management` → 308 → `/societysphere`, with query string and anchor kept |
| Visual review | Desktop 1366 px and mobile 390 px screenshots of 9 key pages, plus automated contrast, text-size and tap-target checks | 9 issues found and **fixed the same day** (commit `fdb35eb`); see §6 |
| Backend inquiry workflow | 28 backend integration tests (`dotnet test`) | **28/28 passed** today |
| Admin dashboard in a browser | **Not assessed live**: it is disabled in production (`/admin/login` shows 404 by design) | Assessed from code and tests only |

External links: `tel:`, `mailto:` and the Google Maps link work. `wa.me` could not be reached from the office network used for testing (blocked by the network, not a site fault). The inquiry flow test confirmed the WhatsApp URL is built correctly.

## 2. Page inventory (live)

| Group | Pages |
|---|---|
| Core | `/`, `/solutions` (compare), `/societysphere`, `/educationsphere`, `/industries`, `/pricing`, `/contact`, `/about`, `/faq`, `/how-we-work` |
| Audience landing pages | `/solutions/cooperative-housing-society-software`, `/solutions/school-management-software`, `/solutions/coaching-institute-management-software` |
| Interactive demos (sample data) | `/demo/society`, `/demo/education` |
| Content | `/resources`, `/articles` and 8 articles |
| Legal | `/privacy-policy`, `/terms-of-use` (both dated and complete) |
| System | 404 page (`noindex`), `/admin/*` (hidden) |

**No missing core page was found** for a two-product B2B software company at this stage. The only notable absences are real product screenshots and video (§5) and a case-study page, which correctly waits for real customers.

## 3. Findings: navigation, buttons, forms and states

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | Informational | All buttons and links tested lead where their label says; no dead buttons or broken links | Crawl and flow test |
| F-02 | Low | Unknown URLs return **HTTP 200** with the 404 page (a "soft 404"). It is marked `noindex`, so it does not harm search. Normal for a single-page app on Vercel | `curl /does-not-exist` → 200 |
| F-03 | Low | `/pricing/` (trailing slash) also returns 200. Its canonical tag points to `/pricing`, so search engines merge the two. No action needed | Live check |
| F-04 | Informational | Form validation, error messages, focus management and the success screen all work. There is no loading state because nothing is sent to a server | Negative-case test |
| F-05 | Medium | The thank-you screen reads "Almost done… Just press Send". That is honest, but the visitor has to finish the inquiry in another app. See §4 | `MultiStepEnquiryForm.tsx:181-215` |
| F-06 | Low | Mobile: the floating WhatsApp button covers whatever content scrolls under it at the bottom-right (on first load, the right edge of the hero's "EducationSphere" tab). This is normal behaviour for a floating button and was not changed | Screenshot review |

## 4. Inquiry journey and lead capture

### 4.1 The journey today

```
Visitor → product page → "Request a SocietySphere/EducationSphere Demo"
 → /contact?product=…&demo=true → 4-step form (Solution, Organization, Contact, Review)
 → WhatsApp opens with the inquiry pre-typed → visitor presses Send  ← the inquiry exists only from here
 → owner replies on WhatsApp → demo → onboarding (all manual, outside the website)
```

### 4.2 Where potential customers can be lost

| Drop-off point | Why | Can we see it today? |
|---|---|---|
| 1. Leaves a product page without clicking a CTA | Normal browsing drop-off | **No**: no analytics |
| 2. Abandons the 4-step form | Form length (4 steps for about 6 required inputs) | **No** |
| 3. **Fills the form but never presses Send in WhatsApp** (WhatsApp not installed on a desktop, WhatsApp Web not logged in, pop-up blocked, distracted) | The website has no copy of the inquiry | **No, and the lead is lost completely** |
| 4. Sends, but the reply comes late | One WhatsApp number, manual follow-up | Only from WhatsApp itself |

Drop-off 3 is the most significant business gap found in this audit. The form collects everything needed and then depends on a second action in a different app. A desktop visitor without WhatsApp Web set up is the most likely case. Options to fix it are compared in the [Roadmap, R-03](VEDANSH_FUTURE_DEVELOPMENT_ROADMAP.md).

> **Update 14 Dec 2026:** option A is built. Every submission is now also emailed to the business inbox through `/api/inquiry`, and the confirmation screen says "All done" once the copy is confirmed. It switches on when the owner sets `GMAIL_APP_PASSWORD`.

### 4.3 Lead management capabilities (built in the backend, not live)

| Capability | Status in code |
|---|---|
| Storage of every inquiry with a reference number | ✅ (`ContactEnquiry`) |
| Owner notification email and visitor acknowledgement email | ✅ plain text via Gmail SMTP; failures logged, **not retried** |
| Duplicate detection | ✅ same mobile and product within 2 minutes (mobile number not normalized, so `+91 98…` and `98…` count as different) |
| Spam protection | ✅ honeypot field and rate limit of 5 per IP per 10 minutes |
| Dashboard: totals, new, follow-ups due today and overdue, by product, status and source, recent 10 | ✅ |
| Search, filter (product, status, source, city, dates), pagination | ✅ |
| Status, assignment and follow-up date updates; notes | ✅ |
| CSV export (Admin role only, protected against spreadsheet formula injection) | ✅ |
| Status set requested in the brief vs the code | New ✅, Contacted ✅, Demo scheduled ✅, **Demo completed ❌**, Proposal shared ✅ (`Proposal`), Converted ✅, **Not interested ❌** (only `Closed`), Closed ✅. Extra: `Qualified`, `FollowUpRequired` |
| Campaign/UTM stored with the inquiry | ❌ (it only reaches the WhatsApp message text) |
| History of who changed the status and when | ❌ (notes only) |
| Follow-up reminders (email or notification) | ❌ (the dashboard shows due and overdue counts only) |
| Conversion reporting (inquiry → converted, by product and source) | Partial: counts by status, product and source exist, but there is no time-based funnel |

**CRM recommendation:** do **not** adopt a paid CRM now. The built-in admin covers a single-person sales process. Revisit if more than one salesperson is handling leads, or if monthly inquiry volume makes the dashboard hard to work with.

## 5. Product positioning and customer understanding

### SocietySphere (`/societysphere`)

| Question a committee member asks | Answered? | Notes |
|---|---|---|
| What problems does it solve? | ✅ | "Common Challenges" section, plus the "Who It's For" and "Built for Every Role" sections |
| How do maintenance and payments work? | ✅ described | Billing and payment-tracking feature cards; the interactive demo shows sample dues |
| How do residents and committees benefit? | ✅ | Role-based sections (secretary, treasurer, residents) |
| What are the actual capabilities? | ⚠️ **Not verifiable** | The product's own code is not in this repository, so the feature lists could not be checked against the real software. The owner should confirm each listed feature ([Roadmap R-09](VEDANSH_FUTURE_DEVELOPMENT_ROADMAP.md)) |
| How do I request a demo? | ✅ | "Request a SocietySphere Demo" in the hero, mid-page and closing sections |

### EducationSphere (`/educationsphere`)

The same structure and the same result. It has an extra "Choose Your Institution Type" selector (school, college, coaching, tuition, training). Feature claims are **not verifiable** here either.

### Gaps that lower confidence for a buyer

1. **No real product screenshots or video.** Every visual is a hand-built mockup with sample data. Buyers of business software usually want to see the actual screens before booking a call.
2. **No proof points yet**: no testimonials, case studies or customer logos. This is correctly left empty instead of being invented. It will need filling as soon as the first customer agrees.
3. **Pricing shows no figures.** `/pricing` explains what affects a quote and offers a quote form. That is acceptable for B2B, but some visitors leave without contacting anyone when there is no indication of cost. This is a business decision ([Business Recommendations §3](VEDANSH_BUSINESS_GROWTH_RECOMMENDATIONS.md)).
4. **The home page is long** (14 sections, about 18,500 px on mobile) and partly repeats itself. The owner reviewed this on 14 Dec 2026 and decided to **defer** it until traffic data exists.

## 6. UI/UX and responsive design

**Overall:** consistent, modern and professional. There is one type family (Inter), a consistent spacing system (`tokens.css`), product colours applied the same way across all pages, and a global keyboard focus style (`:focus-visible`). Animations are switched off for visitors who ask for reduced motion (4 stylesheets honour `prefers-reduced-motion`).

Issues found and **fixed on 14 Dec 2026** (commit `fdb35eb`, verified live on 29 pages at two widths):

| Fixed issue | Before | After |
|---|---|---|
| White strip between the dark closing section and the dark footer (Home, About) | 64 px white gap | None |
| City list clipped mid-row | Last row cut off | All 20 cities visible |
| Same sample numbers shown twice in the hero card | Duplicate | Once |
| Lone arrow row in the challenge cards | Wasted row | Divider line |
| Button text contrast (white on teal) | 3.1 : 1 | 4.6 : 1 (WCAG AA) |
| Section labels, small grey text, "Sample Data" badge, "Paid" badge | 3.3–3.9 : 1 | ≥ 4.5 : 1 |
| Mobile footer tap targets | 19 px tall | 40 px tall |
| Headings leaving one orphan word on the last line | Frequent | Balanced line breaks |
| Mobile trust list alignment | Icon and text misaligned | Aligned |

Remaining UI observations (none blocking):

| ID | Priority | Observation |
|---|---|---|
| U-01 | P3 | Home page length and repetition (deferred by the owner) |
| U-02 | P3 | Some small inline links on product pages ("Or explore the interactive demo", contact links) are 23–25 px tall on mobile. They meet the WCAG 2.2 AA minimum of 24 px or are just under it; 40 px+ would be more comfortable |
| U-03 | P3 | The mockup dashboards use 11 px labels. Acceptable for an illustration, but slightly small on phones |

## 7. Admin and content management (phase 7)

* **How content is managed today:** all copy lives in TypeScript data files (`src/data/*.ts`, `src/lib/products.ts`). A change is a code edit and a push, and Vercel publishes it in under a minute. The festive campaign banner is already driven by configuration (`festiveCampaign.ts`, with start and end dates).
* **Assessment:** a CMS is **not justified now**. The site is maintained by one owner with developer help, content changes are rare, and a CMS would add hosting, authentication, security surface and cost.
* **What would justify one later:** someone without code access needing to publish articles weekly, or frequent campaign changes. In that case, prefer a Git-based CMS that edits the same data files over a database-backed one.
* **Keep static:** product names, positioning, legal pages, contact details (they change rarely and need review).
* **Candidates for self-service later:** articles, announcements and campaign banners, FAQs.
