import { useLayoutEffect } from "react";
import { COMPANY_NAME, SITE_URL } from "../lib/constants";

interface SeoProps {
  title: string;
  description: string;
  canonicalPath: string;
  ogImage?: string;
  /** Keep the page out of search results (e.g. the 404 page). */
  noindex?: boolean;
}

// PNG, not SVG: WhatsApp, Facebook, LinkedIn and X do not render SVG preview images.
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-default.png`;

export default function Seo({ title, description, canonicalPath, ogImage, noindex }: SeoProps) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const image = ogImage ?? DEFAULT_OG_IMAGE;

  // index.html carries homepage title/description/OG tags for crawlers that do not
  // run JavaScript. React adds this page's tags next to them rather than replacing
  // them, so remove the static set; otherwise every page has two descriptions and
  // two og:url values, and the homepage's come first.
  useLayoutEffect(() => {
    document.head.querySelectorAll("[data-static-head]").forEach((el) => el.remove());
  }, []);

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      {noindex && <meta name="robots" content="noindex" />}
      <link rel="canonical" href={canonicalUrl} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={image} />
      <meta property="og:site_name" content={COMPANY_NAME} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
    </>
  );
}
