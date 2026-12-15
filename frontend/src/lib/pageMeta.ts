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
    title: "Vedansh Software Services | SocietySphere & EducationSphere Management Software",
    description: "Vedansh Software Services makes SocietySphere, society management software for housing societies, and EducationSphere, education management software for schools and coaching classes. Request a free demo.",
  },
  "/solutions": {
    title: "Our Products: SocietySphere & EducationSphere | Vedansh Software Services",
    description: "Compare Vedansh Software Services' two products: SocietySphere, society management software for housing societies, and EducationSphere, education management software for schools and coaching institutes.",
  },
  "/industries": {
    title: "Industries We Serve | Vedansh Software Services",
    description: "Vedansh Software Services supports residential housing societies, cooperative societies, schools, colleges, coaching institutes, tuition classes, and training institutes.",
  },
  "/demo/society": {
    title: "SocietySphere Interactive Demo (Fictional Data) | Vedansh Software Services",
    description: "Explore a read-only, fictional demo of SocietySphere, our society management system: resident records, maintenance tracking, notices, and complaints. Then request a live demo.",
  },
  "/demo/education": {
    title: "EducationSphere Interactive Demo (Fictional Data) | Vedansh Software Services",
    description: "Explore a read-only, fictional demo of EducationSphere, our education management system: student records, batches, fees, and examination results. Then request a live demo.",
  },
  "/about": {
    title: "About Us | Vedansh Software Services",
    description: "Vedansh Software Services builds practical software for residential housing societies and educational institutions, focused on simplifying operations through reliable technology.",
  },
  "/contact": {
    title: "Contact Us | Vedansh Software Services",
    description: "Contact Vedansh Software Services by phone, email, or WhatsApp, or request a free demo of SocietySphere, our society management software, or EducationSphere, our education management software.",
  },
  "/pricing": {
    title: "Request Pricing | Vedansh Software Services",
    description: "Request a pricing quote for SocietySphere (society management system) or EducationSphere (education management system), tailored to your organization's size, modules and requirements.",
  },
  "/faq": {
    title: "Frequently Asked Questions | Vedansh Software Services",
    description: "Answers to common questions about SocietySphere, our society management software, and EducationSphere, our education management software: demos, customization, pricing, and security.",
  },
  "/how-we-work": {
    title: "How We Work | Trust & Transparency | Vedansh Software Services",
    description: "How product demonstrations, customization requests, pricing, data handling, and support work at Vedansh Software Services — explained honestly, with no fabricated claims.",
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
    description: "Privacy Policy for Vedansh Software Services describing what inquiry information we collect, why, how it is used, and how you can request correction or deletion.",
  },
  "/terms-of-use": {
    title: "Terms of Use | Vedansh Software Services",
    description: "Terms of Use for the Vedansh Software Services website, covering acceptable use, inquiry submissions, and intellectual property.",
  },
  "/solutions/cooperative-housing-society-software": {
    title: "Cooperative Housing Society Software in India | SocietySphere by Vedansh Software Services",
    description: "SocietySphere is society management software built around how cooperative housing societies actually operate: committee elections, AGMs, audits, and transparent financial reporting.", ogImage: PRODUCTS.society.ogImage,
  },
  "/solutions/school-management-software": {
    title: "School Management Software | EducationSphere by Vedansh Software Services",
    description: "EducationSphere is school management software built around how schools actually operate: multi-grade structures, parent communication, and academic administration across classes and sections.", ogImage: PRODUCTS.education.ogImage,
  },
  "/solutions/coaching-institute-management-software": {
    title: "Coaching Class Management Software | EducationSphere by Vedansh Software Services",
    description: "EducationSphere is coaching class management software built around how coaching institutes actually operate: multiple concurrent batches, exam-focused tracking, and fast-moving enrollment.", ogImage: PRODUCTS.education.ogImage,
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
  return { title: `${article.title} | Vedansh Software Services`, description: article.metaDescription };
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
