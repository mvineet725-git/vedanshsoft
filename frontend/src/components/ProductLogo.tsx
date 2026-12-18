import type { ProductKey } from "../lib/products";
import { COMPANY_NAME } from "../lib/constants";
import { PRODUCTS } from "../lib/products";
import "./ProductLogo.css";

/**
 * Product marks for SocietySphere and EducationSphere. They share the company
 * logo's rounded-square shape so they read as one family, and each carries
 * its own colors and symbol: a sphere with an orbit (the "Sphere" in both
 * names) around a house (SocietySphere) or a graduation cap (EducationSphere).
 * Static copies for documents and favicons live in public/brand/.
 */
const MARK_COLORS: Record<ProductKey, { from: string; to: string; ring: string; orbit: string }> = {
  society: { from: "#0f4c8a", to: "#0a2e57", ring: "#22c3d6", orbit: "#7fdcea" },
  education: { from: "#13704a", to: "#0b3a2a", ring: "#4f9dff", orbit: "#8fd9b0" },
};

interface ProductMarkProps {
  product: ProductKey;
  size?: number;
  className?: string;
}

export function ProductMark({ product, size = 40, className }: ProductMarkProps) {
  const c = MARK_COLORS[product];
  const gradientId = `${product}-sphere-mark`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.from} />
          <stop offset="100%" stopColor={c.to} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(-24 32 32)" fill="none" stroke={c.orbit} strokeOpacity="0.6" strokeWidth="2" />
      <circle cx="32" cy="32" r="16.5" fill="none" stroke={c.ring} strokeWidth="3" />
      {product === "society" ? (
        <>
          <path d="M23 33.5 L32 25.5 L41 33.5 V42 H23 Z" fill="#ffffff" strokeLinejoin="round" />
          <rect x="29.5" y="35.5" width="5" height="6.5" rx="1" fill={c.to} />
        </>
      ) : (
        <>
          <path d="M19.5 30 L32 24 L44.5 30 L32 36 Z" fill="#ffffff" />
          <path d="M25 33 V38.5 C25 41.5 39 41.5 39 38.5 V33 L32 36.4 Z" fill="#ffffff" fillOpacity="0.88" />
          <path d="M44.5 30 V37" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      <circle cx="54.2" cy="22" r="3.2" fill={c.ring} />
    </svg>
  );
}

interface ProductLogoProps {
  product: ProductKey;
  /** "dark" text for light backgrounds, "light" text for dark backgrounds. */
  variant?: "dark" | "light";
  size?: number;
  /** Show "by Vedansh Software Services" under the name. */
  showCompany?: boolean;
  className?: string;
}

export default function ProductLogo({ product, variant = "dark", size = 40, showCompany = false, className }: ProductLogoProps) {
  const brand = PRODUCTS[product];
  const [first] = brand.name.split("Sphere");
  return (
    <span className={`product-logo product-logo-${product} product-logo-${variant} ${className ?? ""}`}>
      <ProductMark product={product} size={size} />
      <span className="product-logo-text">
        <span className="product-logo-name" style={{ fontSize: size * 0.5 }}>
          {first}
          <span className="product-logo-accent">Sphere</span>
        </span>
        {showCompany && <span className="product-logo-company">by {COMPANY_NAME}</span>}
      </span>
    </span>
  );
}
