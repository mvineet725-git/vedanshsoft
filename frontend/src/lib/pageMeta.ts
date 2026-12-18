import { ARTICLES } from "../data/articles/content.ts";
import type { Article } from "../data/articles/types.ts";
import { PRODUCTS } from "./products.ts";

/**
 * Title, description and link-preview image of every public page, in one place.
 *
 * Used twice: each page's <Seo> reads its entry here, and the build (vite.config.ts)
 * writes a static HTML <head> for every page from the same data, so search engines
 * and link previews (WhatsApp, LinkedIn, Facebook) that do not run JavaScript see the
 * right page. The build fails if a URL in public/sitemap.xml has no entry here, or
 * an entry here is missing from the sitemap. Keep this file free of React and CSS
 * imports: vite.config.ts loads it in Node.
 */
export interface PageMeta {
  title: string;
  description: string;
  /** Site-relative preview image; the default image is used when omitted. */
  ogImage?: string;
}

// Keep in step with SITE_URL in src/components/Seo.tsx.
export const SITE_URL = "https://www.vedanshsoft.com";
export const DEFAULT_OG_IMAGE = "/og-default.png";

/** Pages whose metadata lives only here. Product pages use products.ts; articles use their content. */
export const STATIC_PAGE_META = {
  "/": {
    title: "SocietySphere & EducationSphere | Vedansh Software Services",
    description: "Vedansh Software Services makes SocietySphere for housing societies and EducationSphere for schools and coaching classes. Request a free demo.",
  },
  "/solutions": {
    title: "Our Products: SocietySphere & EducationSphere",
    description: "Compare our two products: SocietySphere for housing societies and EducationSphere for schools, colleges and coaching institutes.",
  },
  "/industries": {
    title: "Industries We Serve | Vedansh Software Services",
    description: "Software for housing societies, cooperative societies, schools, colleges, coaching institutes, tuition classes and training institutes.",
  },
  "/demo/society": {
    title: "SocietySphere Interactive Demo (Fictional Data)",
    description: "A read-only demo of SocietySphere with fictional data: resident records, maintenance tracking, notices and complaints. Then request a live demo.",
  },
  "/demo/education": {
    title: "EducationSphere Interactive Demo (Fictional Data)",
    description: "A read-only demo of EducationSphere with fictional data: student records, batches, fees and exam results. Then request a live demo.",
  },
  "/about": {
    title: "About Us | Vedansh Software Services",
    description: "Vedansh Software Services builds practical software for housing societies and educational institutions, focused on simplifying everyday operations.",
  },
  "/contact": {
    title: "Contact Us | Vedansh Software Services",
    description: "Contact Vedansh Software Services by phone, email or WhatsApp, or request a free demo of SocietySphere or EducationSphere.",
  },
  "/pricing": {
    title: "Pricing: SocietySphere & EducationSphere",
    description: "Get a quote for SocietySphere or EducationSphere based on your size, the modules you need and your requirements. Setup and training included.",
  },
  "/faq": {
    title: "Frequently Asked Questions | Vedansh Software Services",
    description: "Answers to common questions about SocietySphere and EducationSphere: demos, customization, pricing, data handling and security.",
  },
  "/how-we-work": {
    title: "How We Work | Vedansh Software Services",
    description: "How demos, customization requests, pricing, data handling and support work at Vedansh Software Services, explained honestly.",
  },
  "/resources": {
    title: "Resources & Tools | Vedansh Software Services",
    description: "Interactive tools to help you decide which software fits your organization: a requirements checklist and an implementation readiness checklist.",
  },
  "/articles": {
    title: "Articles & Guides | Vedansh Software Services",
    description: "Practical guides on digitizing housing society management and education institution administration — written to help, not to sell.",
  },
  "/privacy-policy": {
    title: "Privacy Policy | Vedansh Software Services",
    description: "How Vedansh Software Services collects, uses and protects inquiry information, and how you can request correction or deletion.",
  },
  "/terms-of-use": {
    title: "Terms of Use | Vedansh Software Services",
    description: "Terms of Use for the Vedansh Software Services website, covering acceptable use, inquiry submissions, and intellectual property.",
  },
  "/solutions/cooperative-housing-society-software": {
    title: "Cooperative Housing Society Software | SocietySphere",
    description: "SocietySphere is software for cooperative housing societies, built around committee terms, AGMs, audits, resolutions and clear financial reports.", ogImage: PRODUCTS.society.ogImage,
  },
  "/solutions/school-management-software": {
    title: "School Management Software | EducationSphere",
    description: "EducationSphere is school management software built for multi-grade structures, parent communication and administration across classes and sections.", ogImage: PRODUCTS.education.ogImage,
  },
  "/solutions/coaching-institute-management-software": {
    title: "Coaching Class Management Software | EducationSphere",
    description: "EducationSphere is coaching class management software built for concurrent batches, exam-focused tracking and fast-moving enrollment.", ogImage: PRODUCTS.education.ogImage,
  },
} satisfies Record<string, PageMeta>;

export type StaticPagePath = keyof typeof STATIC_PAGE_META;

/** Props for <Seo> on a page listed in STATIC_PAGE_META. */
export function staticPageSeo(path: StaticPagePath) {
  const meta: PageMeta = STATIC_PAGE_META[path];
  return {
    title: meta.title,
    description: meta.description,
    canonicalPath: path,
    ogImage: meta.ogImage ? `${SITE_URL}${meta.ogImage}` : undefined,
  };
}

/** Metadata of an article page. */
export function articleMeta(article: Article): PageMeta {
  // Keep the company suffix only while the title still fits in a search result (about 60 characters).
  const withCompany = `${article.title} | Vedansh Software Services`;
  return { title: withCompany.length <= 60 ? withCompany : article.title, description: article.metaDescription };
}

/** Every public page with its metadata: static pages, both product pages and every article. */
export function allPageMeta(): Array<{ path: string; meta: PageMeta }> {
  return [
    ...Object.entries(STATIC_PAGE_META).map(([path, meta]: [string, PageMeta]) => ({ path, meta })),
    ...Object.values(PRODUCTS).map((product) => ({
      path: product.path,
      meta: { title: product.seoTitle, description: product.seoDescription, ogImage: product.ogImage },
    })),
    ...ARTICLES.map((article) => ({ path: `/articles/${article.slug}`, meta: articleMeta(article) })),
  ];
}
