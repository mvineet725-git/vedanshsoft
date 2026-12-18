import Layout from "../components/Layout";
import Seo from "../components/Seo";
import DashboardMockup from "../components/DashboardMockup";
import { EDUCATION_SAMPLE_METRICS } from "../data/siteContent";
import FeatureExplorer from "../components/FeatureExplorer";
import ProductScreens from "../components/ProductScreens";
import InstitutionTypeSelector from "../components/InstitutionTypeSelector";
import PersonaMessaging from "../components/PersonaMessaging";
import {
  ProductAudience,
  ProductBenefits,
  ProductEnquiry,
  ProductFaq,
  ProductHero,
  ProductJsonLd,
} from "../components/ProductPageSections";
import { EDUCATION_EXPLORER_FEATURES } from "../data/educationFeatures";
import { EDUCATION_PERSONAS } from "../data/personas";
import { EnquirySource } from "../types/enquiry";
import { EDUCATION } from "../lib/products";
import { SITE_URL } from "../lib/constants";
import { useTrackPageView } from "../lib/useTrackPageView";
import "./SolutionPage.css";

// EducationSphere product page, served at /educationsphere (the old
// /solutions/education-management URL redirects here).
export default function EducationManagementPage() {
  useTrackPageView("education", "education_management");

  return (
    <Layout>
      <Seo
        title={EDUCATION.seoTitle}
        description={EDUCATION.seoDescription}
        canonicalPath={EDUCATION.path}
        ogImage={`${SITE_URL}${EDUCATION.ogImage}`}
      />
      <ProductJsonLd product="education" />

      <ProductHero
        product="education"
        intro={
          <>
            EducationSphere is education management software for coaching centers, tuition classes, schools,
            colleges, and training institutes: students, admissions, fees, attendance, classes and batches,
            teachers, examinations, and academic administration in one place.
          </>
        }
        visual={<DashboardMockup tab="education" metrics={EDUCATION_SAMPLE_METRICS} title="EducationSphere" />}
      />

      <ProductAudience product="education" heading="Built for Educational Institutions of Every Size" />

      <section className="section">
        <div className="container">
          <div className="section-head" style={{ margin: "0 auto var(--space-7)", textAlign: "center" }}>
            <span className="eyebrow">Choose Your Institution Type</span>
            <h2>See What's Relevant to Your Institution</h2>
            <p className="text-muted" style={{ marginTop: "var(--space-4)" }}>
              Select the type of institution you run to see illustrative sample metrics relevant to it.
            </p>
          </div>
          <InstitutionTypeSelector />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head" style={{ margin: "0 auto var(--space-7)", textAlign: "center" }}>
            <span className="eyebrow">Features</span>
            <h2>Everything EducationSphere Helps Your Institution Manage</h2>
            <p className="text-muted" style={{ marginTop: "var(--space-4)" }}>
              Select a category below to explore how each feature works.
            </p>
          </div>
          <FeatureExplorer
            features={EDUCATION_EXPLORER_FEATURES}
            demoLink={EDUCATION.demoPath}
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

      <ProductScreens product="education" />

      <ProductBenefits product="education" />

      <section className="section">
        <div className="container">
          <div className="section-head" style={{ margin: "0 auto var(--space-7)", textAlign: "center" }}>
            <span className="eyebrow">Built for Every Role</span>
            <h2>What Matters to You Depends on Your Role</h2>
            <p className="text-muted" style={{ marginTop: "var(--space-4)" }}>
              Select your role to see what's most relevant to you.
            </p>
          </div>
          <PersonaMessaging personas={EDUCATION_PERSONAS} />
        </div>
      </section>

      <ProductFaq product="education" />

      <ProductEnquiry
        product="education"
        source={EnquirySource.EducationPage}
        intro="Tell us about your institution and we'll show you how EducationSphere can simplify your administration."
      />
    </Layout>
  );
}
