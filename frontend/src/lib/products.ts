// Explicit .ts extension: vite.config.ts (Node module resolution) imports this file too.
import { ProductInterest } from "../types/enquiry.ts";

/**
 * Single source of truth for the two product brands. Every customer-facing
 * product name, tagline, color and URL should come from here, so a future
 * change happens in one place. See PRODUCT_BRANDING_GUIDELINES.md.
 *
 * The internal identifiers stay generic on purpose and must NOT be renamed
 * for branding: ProductInterest.SocietyManagementSoftware /
 * EducationManagementSoftware (stored in the database and sent to the API),
 * the analytics product keys "society" / "education", the ?product=society /
 * ?product=education URL parameters and the /demo/society, /demo/education
 * routes.
 */
export type ProductKey = "society" | "education";

export interface ProductBrand {
  key: ProductKey;
  /** Official product name, always written as one word with two capitals. */
  name: string;
  /** Product category, used after the name: "SocietySphere — Society Management System". */
  category: string;
  /** Approved positioning line, without the product name. */
  tagline: string;
  /** Approved positioning statement in full. */
  positioning: string;
  /** One-sentence description for cards and metadata. */
  summary: string;
  /** Canonical product page. */
  path: string;
  /** Read-only interactive demo. */
  demoPath: string;
  /** Contact page preselected for a demo of this product. */
  demoEnquiryPath: string;
  /** Pricing page preselected for this product. */
  pricingEnquiryPath: string;
  /** Social-sharing image (1200x630 PNG in /public). */
  ogImage: string;
  /** Product page <title>. Also written into the page's static HTML at build time (vite.config.ts). */
  seoTitle: string;
  /** Product page meta description. Also written into the page's static HTML at build time. */
  seoDescription: string;
  /** Owner-approved starting price per year (Dec 2026). Change only with the owner's approval. */
  startingPrice: { amount: number; unit: string };
  productInterest: ProductInterest;
}

/** What every plan includes, shown next to the starting prices. */
export const PRICE_INCLUDES = "Setup and training included";

export const PRODUCTS: Record<ProductKey, ProductBrand> = {
  society: {
    key: "society",
    name: "SocietySphere",
    category: "Society Management System",
    tagline: "Smarter Society Management, Simpler Community Living.",
    positioning: "SocietySphere — Smarter Society Management, Simpler Community Living.",
    summary:
      "Society management software for housing societies, cooperative housing societies, apartment associations and residential communities.",
    path: "/societysphere",
    demoPath: "/demo/society",
    demoEnquiryPath: "/contact?product=society&demo=true",
    pricingEnquiryPath: "/pricing?product=society",
    startingPrice: { amount: 10000, unit: "society" },
    ogImage: "/og-societysphere.png",
    seoTitle: "SocietySphere: Housing Society Management Software",
    seoDescription:
      "SocietySphere is society management software for housing societies, cooperative societies and apartment associations: residents, maintenance and notices.",
    productInterest: ProductInterest.SocietyManagementSoftware,
  },
  education: {
    key: "education",
    name: "EducationSphere",
    category: "Education Management System",
    tagline: "Smarter Education Management, Better Learning Administration.",
    positioning: "EducationSphere — Smarter Education Management, Better Learning Administration.",
    summary:
      "Education management software for coaching centers, tuition classes, schools, colleges and training institutes.",
    path: "/educationsphere",
    demoPath: "/demo/education",
    demoEnquiryPath: "/contact?product=education&demo=true",
    pricingEnquiryPath: "/pricing?product=education",
    startingPrice: { amount: 15000, unit: "institute" },
    ogImage: "/og-educationsphere.png",
    seoTitle: "EducationSphere: School & Coaching Management Software",
    seoDescription:
      "EducationSphere is education management software for coaching classes, tuition classes, schools and colleges: students, admissions, fees and attendance.",
    productInterest: ProductInterest.EducationManagementSoftware,
  },
};

export const SOCIETY = PRODUCTS.society;
export const EDUCATION = PRODUCTS.education;

/** "SocietySphere — Society Management System" */
export function productFullName(product: ProductBrand): string {
  return `${product.name} — ${product.category}`;
}

/** "Request a SocietySphere Demo" / "Request an EducationSphere Demo". */
/** Indian rupees with Indian digit grouping, e.g. 10000 -> "₹10,000". */
export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/** e.g. "From ₹10,000 per society per year". */
export function startingPriceLabel(product: ProductBrand): string {
  return `From ${formatInr(product.startingPrice.amount)} per ${product.startingPrice.unit} per year`;
}

export function demoCtaLabel(product: ProductBrand): string {
  const article = /^[AEIOU]/.test(product.name) ? "an" : "a";
  return `Request ${article} ${product.name} Demo`;
}

/** The product brand for an enquiry's product interest, if it is one of the two products. */
export function productForInterest(interest: ProductInterest): ProductBrand | undefined {
  return Object.values(PRODUCTS).find((p) => p.productInterest === interest);
}

/**
 * Product for a ?product= URL parameter. Accepts the original keys ("society",
 * "education") that existing links use, and the brand names
 * ("societysphere", "educationsphere"), case-insensitively.
 */
export function productFromParam(param: string | null | undefined): ProductBrand | undefined {
  const value = param?.trim().toLowerCase();
  if (value === "society" || value === "societysphere") return PRODUCTS.society;
  if (value === "education" || value === "educationsphere") return PRODUCTS.education;
  return undefined;
}
