import Layout from "../components/Layout";
import Seo from "../components/Seo";
import DashboardMockup from "../components/DashboardMockup";
import { SOCIETY_SAMPLE_METRICS } from "../data/siteContent";
import FeatureExplorer from "../components/FeatureExplorer";
import ProductScreens from "../components/ProductScreens";
import PersonaMessaging from "../components/PersonaMessaging";
import {
  ProductAudience,
  ProductBenefits,
  ProductEnquiry,
  ProductFaq,
  ProductHero,
  ProductJsonLd,
} from "../components/ProductPageSections";
import { SOCIETY_EXPLORER_FEATURES } from "../data/societyFeatures";
import { SOCIETY_PERSONAS } from "../data/personas";
import { EnquirySource } from "../types/enquiry";
import { SOCIETY } from "../lib/products";
import { SITE_URL } from "../lib/constants";
import { useTrackPageView } from "../lib/useTrackPageView";
import "./SolutionPage.css";

// SocietySphere product page, served at /societysphere (the old
// /solutions/society-management URL redirects here).
export default function SocietyManagementPage() {
  useTrackPageView("society", "society_management");

  return (
    <Layout>
      <Seo
        title={SOCIETY.seoTitle}
        description={SOCIETY.seoDescription}
        canonicalPath={SOCIETY.path}
        ogImage={`${SITE_URL}${SOCIETY.ogImage}`}
      />
      <ProductJsonLd product="society" />

      <ProductHero
        product="society"
        intro={
          <>
            SocietySphere is society management software for Indian housing societies, cooperative housing
            societies, and apartment associations: residents, flats, maintenance collection, payments, expenses,
            complaints, notices, and day-to-day administration in one place.
          </>
        }
        visual={<DashboardMockup tab="society" metrics={SOCIETY_SAMPLE_METRICS} title="SocietySphere" />}
      />

      <ProductAudience product="society" heading="Built for Housing Societies and the People Who Run Them" />

      <section className="section">
        <div className="container">
          <div className="section-head" style={{ margin: "0 auto var(--space-7)", textAlign: "center" }}>
            <span className="eyebrow">Features</span>
            <h2>Everything SocietySphere Helps Your Society Manage</h2>
            <p className="text-muted" style={{ marginTop: "var(--space-4)" }}>
              Select a category below to explore how each feature works.
            </p>
          </div>
          <FeatureExplorer
            features={SOCIETY_EXPLORER_FEATURES}
            demoLink={SOCIETY.demoPath}
            demoLabel="Explore the Interactive Demo"
          />
          <div className="feature-note">
            <span>&#9432;</span>
            <p>
              Feature availability may vary by plan and implementation stage. Features above reflect our current
              product direction; please confirm specific feature availability with our team before purchase.
            </p>
          </div>
        </div>
      </section>

      <ProductScreens product="society" />

      <ProductBenefits product="society" />

      <section className="section">
        <div className="container">
          <div className="section-head" style={{ margin: "0 auto var(--space-7)", textAlign: "center" }}>
            <span className="eyebrow">Built for Every Role</span>
            <h2>What Matters to You Depends on Your Role</h2>
            <p className="text-muted" style={{ marginTop: "var(--space-4)" }}>
              Select your role in the society to see what's most relevant to you.
            </p>
          </div>
          <PersonaMessaging personas={SOCIETY_PERSONAS} />
        </div>
      </section>

      <ProductFaq product="society" />

      <ProductEnquiry
        product="society"
        source={EnquirySource.SocietyPage}
        intro="Tell us about your society and we'll show you how SocietySphere can simplify your day-to-day administration."
      />
    </Layout>
  );
}
