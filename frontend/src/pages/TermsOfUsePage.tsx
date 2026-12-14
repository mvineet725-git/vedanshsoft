import Layout from "../components/Layout";
import Seo from "../components/Seo";
import { Link } from "react-router-dom";
import { COMPANY_ADDRESS_FULL, COMPANY_EMAIL, COMPANY_NAME } from "../lib/constants";
import "./LegalPage.css";

export default function TermsOfUsePage() {
  return (
    <Layout>
      <Seo
        title="Terms of Use | Vedansh Software Services"
        description="Terms of Use for the Vedansh Software Services website, covering acceptable use, inquiry submissions, and intellectual property."
        canonicalPath="/terms-of-use"
      />

      <section className="section" style={{ paddingTop: "var(--space-9)" }}>
        <div className="container">
          <div className="section-head" style={{ margin: "0 auto var(--space-6)", textAlign: "center", maxWidth: "720px" }}>
            <span className="eyebrow">Legal</span>
            <h1>Terms of Use</h1>
            {/* Update this date whenever the terms change. */}
            <p className="text-muted" style={{ marginTop: "var(--space-3)" }}>
              Last updated: <time dateTime="2026-12-14">14 December 2026</time>
            </p>
          </div>

          <div className="legal-content">
            <p>
              These Terms of Use govern your use of www.vedanshsoft.com, operated by {COMPANY_NAME}, of{" "}
              {COMPANY_ADDRESS_FULL}.
            </p>

            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing or using this website, you agree to these Terms of Use. If you do not agree, please
              do not use this website.
            </p>

            <h2>2. Use of the Website</h2>
            <p>
              This website is provided to share information about Vedansh Software Services' products and to
              allow visitors to submit inquiries. You agree to use this website only for lawful purposes and not
              to submit false, misleading, or abusive information through our forms.
            </p>

            <h2>3. Inquiry Submissions</h2>
            <p>
              When you submit an inquiry, you confirm that the information provided is accurate to the best of
              your knowledge. Submission of an inquiry does not create any binding agreement between you and
              Vedansh Software Services.
            </p>

            <h2>4. Privacy</h2>
            <p>
              How we handle the personal information you share with us is described in our{" "}
              <Link to="/privacy-policy">Privacy Policy</Link>.
            </p>

            <h2>5. Demos and Illustrative Content</h2>
            <p>
              The interactive demos, sample dashboards, figures, and example cities on this website use
              fictional data for illustration only. They do not describe real customers or deployments, and
              they are not a promise of specific features, results, or prices. Feature availability and pricing
              are confirmed with you directly before any purchase.
            </p>

            <h2>6. Intellectual Property</h2>
            <p>
              All content on this website, including text, graphics, logos, and software product names, is the
              property of Vedansh Software Services unless otherwise noted, and may not be reproduced without
              permission.
            </p>

            <h2>7. Third-Party Services and Links</h2>
            <p>
              This website links to services run by others, such as WhatsApp, email, and Google Maps. Your use
              of those services is governed by their own terms and privacy policies, and we are not responsible
              for their content or availability.
            </p>

            <h2>8. No Warranty</h2>
            <p>
              This website and its content are provided on an "as is" basis. While we aim to keep information
              accurate and up to date, we do not guarantee that all content is free of errors at all times.
            </p>

            <h2>9. Limitation of Liability</h2>
            <p>
              Vedansh Software Services shall not be liable for any indirect or consequential loss arising from
              the use of this website, to the extent permitted by applicable law.
            </p>

            <h2>10. Governing Law and Jurisdiction</h2>
            <p>
              These Terms of Use are governed by the laws of India. Any dispute arising from them or from your
              use of this website is subject to the exclusive jurisdiction of the courts at Nagpur, Maharashtra.
            </p>

            <h2>11. Changes to These Terms</h2>
            <p>
              We may update these Terms of Use from time to time. Continued use of the website after changes
              constitutes acceptance of the revised terms.
            </p>

            <h2>12. Contact</h2>
            <p>
              For questions about these Terms of Use, contact us at{" "}
              <a href={`mailto:${COMPANY_EMAIL}`}>{COMPANY_EMAIL}</a>.
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
}
