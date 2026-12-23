import { lazy, Suspense, type ComponentProps } from "react";
import Icon from "./Icon";
import LoadErrorBoundary from "./LoadErrorBoundary";
import { COMPANY_EMAIL, COMPANY_NAME, COMPANY_PHONE_DISPLAY, COMPANY_PHONE_TEL, whatsappLink } from "../lib/constants";
import type MultiStepEnquiryFormComponent from "./MultiStepEnquiryForm";
import "./EnquiryFormLoader.css";

// The inquiry form and its validation libraries (react-hook-form, zod) are the largest part of
// the site's JavaScript, but most visitors only reach the form after scrolling. Loading it as a
// separate chunk keeps it out of the first download; the chunk starts loading as soon as a page
// that shows the form renders.
const MultiStepEnquiryForm = lazy(() => import("./MultiStepEnquiryForm"));

type Props = ComponentProps<typeof MultiStepEnquiryFormComponent>;

// Without the form, visitors can still reach us directly.
function FormError() {
  return (
    <div className="enquiry-form-placeholder enquiry-form-error" role="alert">
      <p>The inquiry form did not load. Please reload the page, or contact us directly:</p>
      <div className="enquiry-form-error-actions">
        <a
          href={whatsappLink(`Hello ${COMPANY_NAME}, I have an inquiry.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary btn-sm"
        >
          <Icon name="whatsapp" size={16} /> WhatsApp Us
        </a>
        <a href={`tel:${COMPANY_PHONE_TEL}`} className="btn btn-secondary btn-sm">
          <Icon name="phone" size={16} /> {COMPANY_PHONE_DISPLAY}
        </a>
        <a href={`mailto:${COMPANY_EMAIL}`} className="btn btn-secondary btn-sm">
          <Icon name="mail" size={16} /> Email Us
        </a>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.location.reload()}>
          Reload the Page
        </button>
      </div>
    </div>
  );
}

export default function EnquiryFormLoader(props: Props) {
  return (
    <LoadErrorBoundary fallback={<FormError />}>
      <Suspense
        fallback={
          <div className="enquiry-form-placeholder" role="status" aria-live="polite">
            Loading the inquiry form…
          </div>
        }
      >
        <MultiStepEnquiryForm {...props} />
      </Suspense>
    </LoadErrorBoundary>
  );
}
