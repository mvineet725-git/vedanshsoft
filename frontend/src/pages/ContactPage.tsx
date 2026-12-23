import { useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import Seo from "../components/Seo";
import { staticPageSeo } from "../lib/pageMeta";
import Icon from "../components/Icon";
import MultiStepEnquiryForm from "../components/EnquiryFormLoader";
import SocialLinks from "../components/SocialLinks";
import {
  COMPANY_NAME,
  COMPANY_ADDRESS_FULL,
  COMPANY_ADDRESS_MAPS_QUERY,
  COMPANY_EMAIL,
  COMPANY_PHONE_DISPLAY,
  COMPANY_PHONE_TEL,
  DEMO_BOOKING_URL,
  whatsappLink,
} from "../lib/constants";
import { EnquirySource, ProductInterest } from "../types/enquiry";
import { track } from "../lib/analytics";
import "./ContactPage.css";
import { productFromParam } from "../lib/products";

export default function ContactPage() {
  const [searchParams] = useSearchParams();
  const productParam = searchParams.get("product");
  const cityParam = searchParams.get("city");
  const wantsDemo = searchParams.get("demo") === "true";
  const { key } = useLocation();

  // On phones and small tablets the form sits below the contact details, so demo links go straight to it.
  useEffect(() => {
    if (wantsDemo && window.matchMedia("(max-width: 900px)").matches) document.getElementById("inquiry-form")?.scrollIntoView();
  }, [wantsDemo, key]);

  const product = productFromParam(productParam);
  const defaultProduct: ProductInterest | undefined = product?.productInterest;
  const productLabel = product ? `${product.name} by ${COMPANY_NAME}` : null;

  const whatsappMessage = [
    "Hi, I would like to inquire about your software solutions.",
    productLabel ? `I'm interested in ${productLabel}.` : null,
    cityParam ? `I'm based in ${cityParam}.` : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Layout>
      <Seo {...staticPageSeo("/contact")} />

      <section className="section" style={{ paddingTop: "var(--space-9)" }}>
        <div className="container contact-grid">
          <div className="contact-info">
            <span className="eyebrow">Contact Us</span>
            <h1>Let's Talk About Your Requirements</h1>
            <p className="text-muted" style={{ marginTop: "var(--space-4)" }}>
              Reach out directly or fill in the inquiry form and our team will get back to you.
            </p>

            <div className="contact-channels">
              <a href={`tel:${COMPANY_PHONE_TEL}`} className="contact-channel" onClick={() => track("phone_click", { page: "contact" })}>
                <span className="contact-channel-icon"><Icon name="phone" /></span>
                <span>
                  <strong>Call Us</strong>
                  <span className="text-muted" style={{ display: "block" }}>{COMPANY_PHONE_DISPLAY}</span>
                </span>
              </a>

              <a
                href={`mailto:${COMPANY_EMAIL}`}
                className="contact-channel"
                onClick={() => track("contact_cta_click", { page: "contact_email" })}
              >
                <span className="contact-channel-icon"><Icon name="mail" /></span>
                <span>
                  <strong>Email Us</strong>
                  <span className="text-muted" style={{ display: "block" }}>{COMPANY_EMAIL}</span>
                </span>
              </a>

              <a
                href={whatsappLink(whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-channel"
                onClick={() => track("whatsapp_click", { page: "contact" })}
              >
                <span className="contact-channel-icon is-whatsapp">
                  <Icon name="whatsapp" />
                </span>
                <span>
                  <strong>WhatsApp Us</strong>
                  <span className="text-muted" style={{ display: "block" }}>Chat with our team</span>
                </span>
              </a>

              {DEMO_BOOKING_URL && (
                <a
                  href={DEMO_BOOKING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-channel"
                  onClick={() => track("demo_booking_click", { page: "contact" })}
                >
                  <span className="contact-channel-icon"><Icon name="calendar" /></span>
                  <span>
                    <strong>Book a Demo Time</strong>
                    <span className="text-muted" style={{ display: "block" }}>Pick a slot that suits you</span>
                  </span>
                </a>
              )}

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${COMPANY_ADDRESS_MAPS_QUERY}`}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-channel"
              >
                <span className="contact-channel-icon"><Icon name="map-pin" /></span>
                <span>
                  <strong>Visit Us</strong>
                  <span className="text-muted" style={{ display: "block" }}>{COMPANY_ADDRESS_FULL}</span>
                </span>
              </a>
            </div>

            <SocialLinks variant="contact" page="contact" />
          </div>

          <div id="inquiry-form">
            <MultiStepEnquiryForm
              source={EnquirySource.ContactPage}
              defaultProduct={defaultProduct}
              defaultCity={cityParam ?? undefined}
              titleLevel={2}
            />
          </div>
        </div>
      </section>
    </Layout>
  );
}
