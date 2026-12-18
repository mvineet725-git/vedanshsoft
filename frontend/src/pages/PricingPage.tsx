import { useEffect } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import Seo from "../components/Seo";
import { staticPageSeo } from "../lib/pageMeta";
import Icon from "../components/Icon";
import ProductLogo from "../components/ProductLogo";
import MultiStepEnquiryForm from "../components/EnquiryFormLoader";
import { PRICE_INCLUDES, PRODUCTS } from "../lib/products";
import { track } from "../lib/analytics";
import { EnquirySource } from "../types/enquiry";
import "./PricingPage.css";

const PRICING_FACTORS = [
  {
    icon: "building" as const,
    title: "Size of Your Organization",
    description: "The number of flats, units, students, or batches affects the overall scope of implementation.",
  },
  {
    icon: "layers" as const,
    title: "Modules You Need",
    description: "Pricing depends on which features and modules are relevant to your day-to-day operations.",
  },
  {
    icon: "clipboard" as const,
    title: "Implementation Requirements",
    description: "Data migration and any customization requirements factor into the overall scope. Setup and training are always included.",
  },
];

export default function PricingPage() {
  const [searchParams] = useSearchParams();
  const { hash } = useLocation();

  // "Get your quote" links jump to the form below with the product preselected.
  useEffect(() => {
    if (hash === "#quote") document.getElementById("quote")?.scrollIntoView({ behavior: "smooth" });
  }, [hash, searchParams]);

  return (
    <Layout>
      <Seo {...staticPageSeo("/pricing")} />

      <section className="pricing-hero">
        <div className="container">
          <span className="eyebrow">Pricing</span>
          <h1>Pricing Built Around Your Organization's Needs</h1>
          <p>
            We quote every organization on its requirements: its size, the modules it needs and any
            customization. Setup and training are included. Tell us about your organization and our team
            will send a quote tailored to your scope.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="pricing-plans-grid">
            {Object.values(PRODUCTS).map((product) => (
              <div className={`card pricing-plan tone-${product.key}`} key={product.key}>
                <ProductLogo product={product.key} size={40} />
                <p className="text-muted pricing-plan-category">{product.category}</p>
                <p className="pricing-plan-from">Pricing</p>
                <p className="pricing-plan-price">
                  Custom Quote
                  <span>Based on your requirements</span>
                </p>
                <p className="pricing-plan-includes">
                  <Icon name="check" size={18} /> {PRICE_INCLUDES}
                </p>
                <Link
                  to={`${product.pricingEnquiryPath}#quote`}
                  className="btn btn-primary btn-block"
                  onClick={() => track("pricing_cta_click", { product: product.key, page: "pricing_plan_card" })}
                >
                  Get Your {product.name} Quote
                </Link>
              </div>
            ))}
          </div>
          <p className="text-muted pricing-plans-note">
            We don&rsquo;t publish fixed price lists, because the price depends on your organization&rsquo;s size,
            the modules you need and any customization. Share your requirements and our team will send your quote.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head" style={{ margin: "0 auto var(--space-7)", textAlign: "center", maxWidth: "720px" }}>
            <span className="eyebrow">How Pricing Works</span>
            <h2>What Affects Your Quote</h2>
            <p className="text-muted" style={{ marginTop: "var(--space-4)" }}>
              Pricing depends on the agreed product scope and commercial terms. Here&rsquo;s what typically factors into a quote.
            </p>
          </div>
          <div className="pricing-factors-grid">
            {PRICING_FACTORS.map((factor) => (
              <div className="card" key={factor.title}>
                <div className="card-icon teal">
                  <Icon name={factor.icon} />
                </div>
                <h4 style={{ marginBottom: "0.6rem" }}>{factor.title}</h4>
                <p className="text-muted">{factor.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="quote" className="section pricing-cta-section" style={{ background: "var(--color-bg-alt)" }}>
        <div className="container pricing-cta-grid">
          <div>
            <h2>Get a Quote for Your Organization</h2>
            <p className="text-muted" style={{ marginTop: "var(--space-3)", maxWidth: "480px" }}>
              Share a few details about your organization and requirements, and our team will follow up
              with a quote tailored to your scope. Any seasonal offer that applies is confirmed with you directly.
            </p>
          </div>
          <MultiStepEnquiryForm
            key={searchParams.get("product") ?? "any"}
            source={EnquirySource.Other}
            title="Request Pricing"
            subtitle="A few quick steps and our team will follow up with a tailored quote."
          />
        </div>
      </section>
    </Layout>
  );
}
