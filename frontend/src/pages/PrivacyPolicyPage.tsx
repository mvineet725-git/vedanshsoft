import Layout from "../components/Layout";
import Seo from "../components/Seo";
import { staticPageSeo } from "../lib/pageMeta";
import { Link } from "react-router-dom";
import {
  COMPANY_ADDRESS_FULL,
  COMPANY_EMAIL,
  COMPANY_NAME,
  COMPANY_PHONE_DISPLAY,
  COMPANY_PHONE_TEL,
  PRIVACY_POLICY_DATE,
} from "../lib/constants";
import { ENQUIRY_API_ENABLED } from "../lib/submitEnquiry";
import "./LegalPage.css";

export default function PrivacyPolicyPage() {
  return (
    <Layout>
      <Seo {...staticPageSeo("/privacy-policy")} />

      <section className="section" style={{ paddingTop: "var(--space-9)" }}>
        <div className="container">
          <div className="section-head" style={{ margin: "0 auto var(--space-6)", textAlign: "center", maxWidth: "720px" }}>
            <span className="eyebrow">Legal</span>
            <h1>Privacy Policy</h1>
            <p className="text-muted" style={{ marginTop: "var(--space-3)" }}>
              Last updated:{" "}
              <time dateTime={PRIVACY_POLICY_DATE}>
                {new Date(PRIVACY_POLICY_DATE).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
              </time>
            </p>
          </div>

          <div className="legal-content">
            <p>
              This Privacy Policy explains how {COMPANY_NAME} (&ldquo;we&rdquo;, &ldquo;us&rdquo;), of{" "}
              {COMPANY_ADDRESS_FULL}, handles personal data that you share with us through{" "}
              <Link to="/">www.vedanshsoft.com</Link>. We handle personal data in accordance with applicable
              Indian law, including the Digital Personal Data Protection Act, 2023 and the Information
              Technology Act, 2000 and the rules made under it.
            </p>

            <h2>1. Information We Collect</h2>
            <p>
              When you submit an inquiry through our website (via the contact form, demo request form, or
              similar), we collect the information you provide, which may include your full name, mobile
              number, email address, organization/society/institute name, city, organization type, product of
              interest, preferred contact method, and any message you include.
            </p>
            <p>
              When you simply browse the website, we do not ask for any personal information, and the website
              does not use cookies. To understand how the website is used, we use Vercel Web Analytics, which
              also does not use cookies: it counts page views and clicks on buttons such as &ldquo;Request a
              Demo&rdquo;, along with general information such as the referring website, country, device type,
              and browser. It does not record what you type into the inquiry form. Like any website, the
              services that deliver it receive basic technical information, such as your IP address and browser
              type, in order to send you the pages (see section 4).
            </p>

            <h2>2. Why We Collect It</h2>
            <p>
              We collect inquiry information to respond to your inquiry, schedule demonstrations, provide
              information about our products, and follow up regarding your interest in our software solutions.
              We process it on the basis of the consent you give when you submit the inquiry form, and only for
              these purposes.
            </p>

            <h2>3. How We Use It</h2>
            <p>
              Your inquiry information is used internally by {COMPANY_NAME} to manage and respond to your
              inquiry, including contacting you by phone, email, or WhatsApp based on your preference. We do
              not sell your personal information to third parties, and we do not use it for unrelated marketing.
            </p>

            <h2>4. Who May Access It</h2>
            <p>
              Inquiry information is accessible only to authorized personnel of {COMPANY_NAME} who need it to
              respond to inquiries and manage customer relationships. When you submit the inquiry form, the
              details you entered are{ENQUIRY_API_ENABLED && " saved in our inquiry database and"} emailed to our
              business email inbox so that we can respond to you. The form
              also prepares a WhatsApp message (or an email) that you can send to us yourself; the privacy terms
              of WhatsApp or your email provider also apply to that message.
              {!ENQUIRY_API_ENABLED && " The website itself does not keep a database of inquiries."}
            </p>
            <p>The website and your inquiry rely on these third-party services:</p>
            <ul>
              {ENQUIRY_API_ENABLED && <li>our hosting provider, which stores our inquiry database for us;</li>}
              <li>
                Vercel, which hosts this website, emails your inquiry form details to our inbox, and provides our
                cookie-free website statistics (Vercel Web Analytics);
              </li>
              <li>WhatsApp (Meta), if you send your inquiry by WhatsApp;</li>
              <li>
                Google Calendar (Google), if you book a demo time: the booking page is run by Google, and the name,
                email and any other details you enter there reach us through our calendar;
              </li>
              <li>
                Gmail (Google), our business email service, which receives the details you submit through the
                inquiry form and any email you send us.
              </li>
            </ul>

            <h2>5. How Long We Retain It</h2>
            <p>
              We keep inquiry information only for as long as it is needed to respond to your inquiry and to
              continue any resulting business discussion. We delete it once it is no longer needed for that
              purpose, or when you withdraw your consent, unless we are required by law to keep it for longer.
            </p>

            <h2>6. How We Protect It</h2>
            <p>
              We take reasonable security measures to protect the inquiry information we receive, and limit
              access to the people who need it to respond to you.
            </p>

            <h2>7. Your Rights</h2>
            <p>You have the right to:</p>
            <ul>
              <li>ask for a summary of the personal data we hold about you and how we have used it;</li>
              <li>ask us to correct, complete, update, or erase your personal data;</li>
              <li>withdraw your consent at any time, as easily as you gave it;</li>
              <li>nominate another person to exercise these rights on your behalf in case of death or incapacity;</li>
              <li>raise a grievance with us, as described in section 9.</li>
            </ul>
            <p>
              To exercise any of these rights, contact us using the details in section 9. Withdrawing consent
              does not affect anything we did with your data before you withdrew it.
            </p>

            <h2>8. Children</h2>
            <p>
              This website and our inquiry form are intended for adults acting for their society, institution,
              or business. If you are under 18, please do not submit an inquiry.
            </p>

            <h2>9. Grievance Officer and Contact</h2>
            <p>
              For any question about this Privacy Policy, to exercise your rights, or to raise a grievance
              about how your personal data is handled, contact our Grievance Officer:
            </p>
            <ul>
              <li>
                Email: <a href={`mailto:${COMPANY_EMAIL}`}>{COMPANY_EMAIL}</a>
              </li>
              <li>
                Phone: <a href={`tel:${COMPANY_PHONE_TEL}`}>{COMPANY_PHONE_DISPLAY}</a>
              </li>
              <li>Post: Grievance Officer, {COMPANY_NAME}, {COMPANY_ADDRESS_FULL}</li>
            </ul>
            <p>
              We will respond to grievances within one month of receiving them. If you are not satisfied with
              our response, you may complain to the Data Protection Board of India.
            </p>

            <h2>10. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. Any changes will be reflected on this page,
              and the &ldquo;Last updated&rdquo; date above will change.
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
}
