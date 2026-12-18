import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Icon from "./Icon";
import FeatureCard from "./FeatureCard";
import FaqAccordion from "./FaqAccordion";
import ProductLogo from "./ProductLogo";
import MultiStepEnquiryForm from "./EnquiryFormLoader";
import { PRODUCT_CONTENT } from "../data/productContent";
import { PRICE_INCLUDES, PRODUCTS, demoCtaLabel, productFullName, type ProductKey } from "../lib/products";
import {
  COMPANY_EMAIL,
  COMPANY_NAME,
  COMPANY_PHONE_DISPLAY,
  COMPANY_PHONE_TEL,
  DEMO_BOOKING_URL,
  SITE_URL,
  SOCIETYSPHERE_SOCIAL_LINKS,
  whatsappLink,
} from "../lib/constants";
import { track } from "../lib/analytics";
import type { EnquirySource } from "../types/enquiry";
import "./ProductPageSections.css";

export function ProductHero({ product, intro, visual }: { product: ProductKey; intro: ReactNode; visual: ReactNode }) {
  const brand = PRODUCTS[product];
  return (
    <section className={`solution-hero tone-${product}`}>
      <div className="container solution-hero-grid">
        <div>
          <ProductLogo product={product} variant="light" size={52} showCompany className="product-hero-logo" />
          <span className="eyebrow">{brand.category}</span>
          <h1>{brand.tagline.replace(/\.$/, "")}</h1>
          <p>{intro}</p>
          <div className="solution-hero-ctas">
            <Link
              to={brand.demoEnquiryPath}
              className="btn btn-primary"
              onClick={() => track("demo_cta_click", { product, page: `${product}_product_hero` })}
            >
              {demoCtaLabel(brand)}
            </Link>
            <Link
              to={brand.pricingEnquiryPath}
              className="btn btn-secondary btn-on-dark"
              onClick={() => track("pricing_cta_click", { product, page: `${product}_product_hero` })}
            >
              Get {brand.name} Pricing
            </Link>
          </div>
          <p className="product-hero-price">
            Pricing quoted on your requirements &middot; {PRICE_INCLUDES.toLowerCase()}
          </p>
          <Link to={brand.demoPath} className="product-hero-demo-link">
            Or explore the interactive {brand.name} demo &rarr;
          </Link>
        </div>
        <div className="solution-hero-visual">{visual}</div>
      </div>
    </section>
  );
}

export function ProductAudience({ product, heading }: { product: ProductKey; heading: string }) {
  const content = PRODUCT_CONTENT[product];
  return (
    <section className="section audience-section">
      <div className="container">
        <div className="section-head" style={{ margin: "0 auto var(--space-6)", textAlign: "center" }}>
          <span className="eyebrow">Who It's For</span>
          <h2>{heading}</h2>
        </div>
        <div className="audience-list">
          {content.organizations.map((item) => (
            <span className={`audience-chip audience-chip-${product}`} key={item}>{item}</span>
          ))}
        </div>
        <div className="audience-list" style={{ marginTop: "var(--space-3)" }}>
          {content.people.map((item) => (
            <span className="audience-chip audience-chip-person" key={item}>{item}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ProductBenefits({ product }: { product: ProductKey }) {
  const brand = PRODUCTS[product];
  return (
    <section className={`section section-alt product-benefits product-benefits-${product}`}>
      <div className="container">
        <div className="section-head" style={{ margin: "0 auto var(--space-7)", textAlign: "center" }}>
          <span className="eyebrow">Business Benefits</span>
          <h2>Why Choose {brand.name}</h2>
        </div>
        <div className="grid grid-4">
          {PRODUCT_CONTENT[product].benefits.map((benefit) => (
            <FeatureCard key={benefit.title} {...benefit} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function ProductFaq({ product }: { product: ProductKey }) {
  const brand = PRODUCTS[product];
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: "860px" }}>
        <div className="section-head" style={{ margin: "0 auto var(--space-7)", textAlign: "center" }}>
          <span className="eyebrow">FAQs</span>
          <h2>{brand.name} Questions, Answered</h2>
        </div>
        <FaqAccordion items={PRODUCT_CONTENT[product].faqs} />
        <p className="text-muted" style={{ textAlign: "center", marginTop: "var(--space-5)" }}>
          More questions? See all <Link to="/faq">frequently asked questions</Link>.
        </p>
      </div>
    </section>
  );
}

export function ProductEnquiry({ product, source, intro }: { product: ProductKey; source: EnquirySource; intro: string }) {
  const brand = PRODUCTS[product];
  return (
    <section className="section solution-cta-section" id="enquiry">
      <div className="container solution-cta-grid">
        <div>
          <h2>{demoCtaLabel(brand)}</h2>
          <p className="text-muted" style={{ marginTop: "var(--space-3)", maxWidth: "480px" }}>{intro}</p>
          <div className="product-contact-card">
            <h3>Prefer to talk to us directly?</h3>
            <ul>
              <li>
                <Icon name="phone" size={18} />
                <a href={`tel:${COMPANY_PHONE_TEL}`}>{COMPANY_PHONE_DISPLAY}</a>
              </li>
              <li>
                <Icon name="whatsapp" size={18} />
                <a
                  href={whatsappLink(`Hi, I would like to know more about ${brand.name} by ${COMPANY_NAME}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track("whatsapp_click", { product, page: `${product}_product_contact` })}
                >
                  WhatsApp us about {brand.name}
                </a>
              </li>
              <li>
                <Icon name="mail" size={18} />
                <a href={`mailto:${COMPANY_EMAIL}?subject=${encodeURIComponent(`${brand.name} inquiry`)}`}>{COMPANY_EMAIL}</a>
              </li>
              {DEMO_BOOKING_URL && (
                <li>
                  <Icon name="calendar" size={18} />
                  <a
                    href={DEMO_BOOKING_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track("demo_booking_click", { product, page: `${product}_product_contact` })}
                  >
                    Book a demo time online
                  </a>
                </li>
              )}
            </ul>
            <Link to={brand.pricingEnquiryPath} className="btn btn-secondary btn-sm">
              Request {brand.name} Pricing
            </Link>
          </div>
        </div>
        <MultiStepEnquiryForm
          source={source}
          defaultProduct={brand.productInterest}
          lockProduct
          title={`${brand.name} Demo Request`}
          subtitle="A few quick steps and our team will reach out to schedule a demo."
        />
      </div>
    </section>
  );
}

/** schema.org SoftwareApplication for a product page. No ratings or prices: none are published (prices are quoted per requirement). */
export function ProductJsonLd({ product }: { product: ProductKey }) {
  const brand = PRODUCTS[product];
  return (
    <script type="application/ld+json">
      {JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: brand.name,
        alternateName: productFullName(brand),
        applicationCategory: "BusinessApplication",
        applicationSubCategory: brand.category,
        operatingSystem: "Web browser",
        description: brand.summary,
        url: `${SITE_URL}${brand.path}`,
        image: `${SITE_URL}${brand.ogImage}`,
        publisher: { "@type": "Organization", name: COMPANY_NAME, url: `${SITE_URL}/` },
        ...(product === "society" && { sameAs: SOCIETYSPHERE_SOCIAL_LINKS.map((link) => link.url) }),
      })}
    </script>
  );
}
