# Product Branding Guidelines

These are the approved brand rules for the products of **Vedansh Software Services**.
Use them for the website, documents, presentations, social media, emails and any
other material that names the products.

The product names below are final. Do not abbreviate, translate or rename them.

---

## 1. The two products

| | SocietySphere | EducationSphere |
|---|---|---|
| **Category** | Society Management System | Education Management System |
| **Positioning** | SocietySphere — Smarter Society Management, Simpler Community Living. | EducationSphere — Smarter Education Management, Better Learning Administration. |
| **Tagline** (without the name) | Smarter Society Management, Simpler Community Living. | Smarter Education Management, Better Learning Administration. |
| **Website page** | https://www.vedanshsoft.com/societysphere | https://www.vedanshsoft.com/educationsphere |
| **Interactive demo** | /demo/society | /demo/education |
| **Colors** | Blue and teal | Green and blue |

The company stays **Vedansh Software Services**. The products are made by the
company; the company is not renamed after either product.

## 2. Target audiences

**SocietySphere**

- Organizations: housing societies, cooperative housing societies, apartment
  associations, residential communities.
- People: society secretaries, presidents, treasurers and cashiers,
  administrators, residents and flat owners.

**EducationSphere**

- Organizations: coaching centers, tuition classes, schools, colleges, training
  institutes, educational organizations.
- People: teachers, administrators, students, parents.

## 3. Writing the names

| Do | Don't |
|---|---|
| SocietySphere | Society Sphere, Societysphere, SOCIETYSPHERE in running text, SS |
| EducationSphere | Education Sphere, Educationsphere, EduSphere, ES |
| SocietySphere by Vedansh Software Services | Vedansh SocietySphere |
| SocietySphere — Society Management System | SocietySphere Software System |

- Always one word with two capital letters.
- On first mention in a page or document, give the category with the name:
  "SocietySphere, our society management system" or
  "SocietySphere (Society Management System)".
- Generic phrases such as "society management software" may still be used to
  describe the category (people search for them), but name the product in the
  same sentence or nearby.
- Capital letters across the whole name are allowed only in designed headings
  and images (for example the category line in the preview images).

### Spelling

Use **US spelling** in everything customers see: organization, center, color,
cooperative, enroll, inquiry (not organisation, centre, colour, co-operative,
enrol, enquiry). Indian legal names keep their official spelling when quoted
exactly, such as the name of an Act.

Code identifiers that use "Enquiry" (`ContactEnquiry`, `/api/enquiries`,
`MultiStepEnquiryForm`, CSS classes such as `enquiry-confirmation`) are not
customer-facing and stay as they are, because the database and the API
depend on them.

## 4. What we may say about the products

- Only describe features that are actually implemented. The feature lists on the
  website carry a note that availability is confirmed during the demo; keep it.
- Do not publish customer counts, testimonials, ratings, prices or performance
  figures unless they are real and can be shown to be true.
- Published starting prices (approved by the owner, Dec 2026): SocietySphere from
  ₹10,000 per society per year, EducationSphere from ₹15,000 per institute per year,
  setup and training included. They live in `startingPrice` in
  `frontend/src/lib/products.ts`; change them only there, and only with the owner's approval.
- Numbers in screenshots and previews are sample data and must be labeled as such.

## 5. Visual identity

### Colors

The colors are defined once, as CSS variables in
`frontend/src/styles/tokens.css`. Use the variables, not raw hex values.

| Token | Hex | Use |
|---|---|---|
| `--ss-900` | `#0a2e57` | SocietySphere dark (backgrounds, gradient end) |
| `--ss-700` | `#0f4c8a` | SocietySphere primary blue |
| `--ss-500` | `#0b7fae` | SocietySphere mid blue |
| `--ss-accent` | `#22c3d6` | SocietySphere teal accent, the "Sphere" in the wordmark |
| `--ss-50` | `#e6f4fa` | SocietySphere light tint |
| `--es-900` | `#0b3a2a` | EducationSphere dark |
| `--es-700` | `#13704a` | EducationSphere primary green |
| `--es-500` | `#18874f` | EducationSphere mid green |
| `--es-blue` | `#2563c7` | EducationSphere blue accent |
| `--es-accent-light` | `#67d9a0` | EducationSphere light green, the "Sphere" on dark backgrounds |
| `--es-50` | `#e8f6ee` | EducationSphere light tint |

The company colors (navy `#0b1f3a`, teal `#2cc3a9`) stay for the company logo,
the header, the footer and company-level pages.

### Product marks

Each product has a square mark from the same family as the company logo: a
rounded square in the product's gradient, a sphere ring with an orbit, and a
glyph (a house for SocietySphere, a graduation cap for EducationSphere).

| File | Use |
|---|---|
| `frontend/src/components/ProductLogo.tsx` | The mark and wordmark in the website. `<ProductLogo product="society" />`; `variant="dark"` on dark backgrounds, `"light"` on light ones; `showCompany` adds "by Vedansh Software Services". |
| `frontend/public/brand/societysphere-mark.svg` | Stand-alone SocietySphere mark (documents, app icons). |
| `frontend/public/brand/educationsphere-mark.svg` | Stand-alone EducationSphere mark. |

Rules:

- Do not change the company logo or the site favicon for product work.
- Do not recolor, stretch or rotate the marks, or put one product's glyph on the
  other's colors.
- Keep clear space around a mark of at least a quarter of its width.
- Smallest size: 24 px on screen.

### Wordmark

The name is set in Inter ExtraBold (800). "Society" or "Education" is white on
dark backgrounds (dark navy on light ones); "Sphere" is in the product accent
color.

### Link-preview images (1200 × 630)

| Image | Used for |
|---|---|
| `frontend/public/og-default.png` | Home page and every page without its own image |
| `frontend/public/og-societysphere.png` | SocietySphere page and the cooperative society page |
| `frontend/public/og-educationsphere.png` | EducationSphere page and the school and coaching pages |

Their sources are in `frontend/design/og/*.svg`. After editing a source, render
it to a 1200 × 630 PNG with the same file name in `frontend/public/`.

## 6. Where the branding lives in the code

Change product names, taglines, URLs and SEO text in **one place**:
`frontend/src/lib/products.ts` (the SEO title and description of every other page live in `frontend/src/lib/pageMeta.ts`). Pages, cards, navigation, the footer, inquiry
messages and the build step that writes the product pages' preview tags all read
from it. Product audiences, benefits and FAQs are in
`frontend/src/data/productContent.ts`. In the backend, the names shown in emails
are in `backend/VedanshSoftware.Api/Common/ProductBranding.cs`.

### Internal identifiers that must not be renamed

Branding is display text only. These stay as they are, because stored data,
the API contract and existing links depend on them:

- The `ProductInterest` enum (`SocietyManagementSoftware = 0`,
  `EducationManagementSoftware = 1`, …) in the backend and frontend.
- Database tables, columns, migrations, namespaces and class names.
- The product keys `society` and `education` (analytics, `?product=` links).
- The demo routes `/demo/society` and `/demo/education`.
- The landing-page URLs under `/solutions/…` (cooperative, school, coaching).

## 7. URLs and redirects

| URL | Status |
|---|---|
| `/societysphere` | SocietySphere product page (canonical) |
| `/educationsphere` | EducationSphere product page (canonical) |
| `/solutions/society-management` | Permanent redirect (308) to `/societysphere` |
| `/solutions/education-management` | Permanent redirect (308) to `/educationsphere` |
| `/solutions` | Page comparing both products |

The redirects are in `frontend/vercel.json`, with a matching client-side
redirect in `frontend/src/App.tsx`. Use the new URLs in all new links, documents
and printed material; the sitemap lists only the new URLs.

## 8. Inquiries

Every demo or pricing inquiry names the product. The WhatsApp and email messages
created by the website start with "I would like a free demo of SocietySphere"
(or EducationSphere) and list Product, Category, Organization, Name, Mobile,
Email, Requirements, Source and Campaign. Links that preselect a product use
`?product=society` or `?product=education`; `?campaign=` names a campaign.

## 9. Company contact details

| | |
|---|---|
| Mobile | +91 91724 76575 |
| Email | vedanshsoft@gmail.com |
| WhatsApp | https://wa.me/919172476575 |
| Website | https://www.vedanshsoft.com |

Keep the Gmail address until a mailbox on the vedanshsoft.com domain has been set
up and tested.
