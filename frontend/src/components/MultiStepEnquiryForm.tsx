import { Fragment, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useSearchParams } from "react-router-dom";
import { enquiryFormSchema, MAX_LENGTH, type EnquiryFormValues } from "../lib/validation";
import {
  CONTACT_METHOD_LABELS,
  EnquirySource,
  PRODUCT_INTEREST_LABELS,
  PreferredContactMethod,
  ProductInterest,
} from "../types/enquiry";
import Icon from "./Icon";
import { COMPANY_EMAIL, COMPANY_NAME, COMPANY_PHONE_DISPLAY, COMPANY_PHONE_TEL, DEMO_BOOKING_URL, whatsappLink } from "../lib/constants";
import { track } from "../lib/analytics";
import { campaignText, submitEnquiry, type Campaign } from "../lib/submitEnquiry";
import { EDUCATION, SOCIETY, productForInterest, productFromParam } from "../lib/products";
import { enquiryMessage, productAnalyticsKey } from "../lib/inquiryMessage";
import "./MultiStepEnquiryForm.css";
import "./EnquiryForm.css";

interface MultiStepEnquiryFormProps {
  source: EnquirySource;
  defaultProduct?: ProductInterest;
  defaultCity?: string;
  lockProduct?: boolean;
  title?: string;
  subtitle?: string;
  /** 2 where the form comes right after the page title; 3 (the default) under the title of a section. */
  titleLevel?: 2 | 3;
}

const ORGANIZATION_TYPE_OPTIONS = [
  "Cooperative Housing Society",
  "Apartment/Residential Complex",
  "School",
  "College",
  "Coaching Institute",
  "Tuition Class",
  "Training Institute",
  "Other",
];

const PRODUCT_OPTIONS = [
  { value: ProductInterest.SocietyManagementSoftware, label: SOCIETY.name, sub: SOCIETY.category, icon: "building" as const },
  { value: ProductInterest.EducationManagementSoftware, label: EDUCATION.name, sub: EDUCATION.category, icon: "graduation" as const },
  { value: ProductInterest.CustomSoftwareDevelopment, label: "Custom Software Development", sub: undefined, icon: "layers" as const },
  { value: ProductInterest.OtherEnquiry, label: "Other Inquiry", sub: undefined, icon: "message" as const },
];

const STEPS = ["Solution", "Organization", "Contact", "Review"];

export default function MultiStepEnquiryForm({
  source,
  defaultProduct,
  defaultCity,
  lockProduct = false,
  title = "Request a Free Demo",
  subtitle = "A few quick steps and our team will reach out to schedule your demo.",
  titleLevel = 3,
}: MultiStepEnquiryFormProps) {
  const Title = titleLevel === 2 ? "h2" : "h3";
  const ReviewTitle = titleLevel === 2 ? "h3" : "h4";
  const [searchParams] = useSearchParams();
  const productParam = searchParams.get("product");
  const resolvedDefaultProduct =
    defaultProduct ??
    productFromParam(productParam)?.productInterest ??
    (productParam === "custom" ? ProductInterest.CustomSoftwareDevelopment : ProductInterest.SocietyManagementSoftware);
  // Campaign information travels with the enquiry: ?campaign= from our own
  // campaign links, or standard utm_* parameters from ads and shared links.
  const campaign: Campaign = {
    campaign: searchParams.get("campaign") ?? searchParams.get("utm_campaign"),
    source: searchParams.get("utm_source"),
    medium: searchParams.get("utm_medium"),
  };

  const steps = lockProduct ? STEPS.slice(1) : STEPS;
  const firstStep = lockProduct ? 1 : 0;

  const [step, setStep] = useState(firstStep);
  const [sent, setSent] = useState<{ name: string; productName?: string; whatsapp: string; mailto: string } | null>(null);
  // Whether we confirmed that the latest submission arrived, and its reference number if it was saved.
  const [received, setReceived] = useState(false);
  const [reference, setReference] = useState<string>();
  const submissionRef = useRef(0);
  // Stays the same until "Submit another inquiry", so a double click is saved only once.
  const submissionKeyRef = useRef<string>(undefined);
  const [hasStarted, setHasStarted] = useState(false);

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquiryFormSchema),
    defaultValues: {
      productInterestedIn: String(resolvedDefaultProduct),
      city: defaultCity ?? searchParams.get("city") ?? "",
      message: searchParams.get("note") ?? "",
      consentAccepted: undefined,
      preferredContactMethod: "",
      websiteUrl: "",
    },
  });

  const values = watch();

  const STEP_FIELDS: Record<number, (keyof EnquiryFormValues)[]> = {
    0: ["productInterestedIn"],
    1: ["organizationName", "organizationType", "city"],
    2: ["fullName", "mobileNumber", "email", "preferredContactMethod"],
    3: ["message", "consentAccepted"],
  };

  const goNext = async () => {
    if (!hasStarted) {
      setHasStarted(true);
      track("enquiry_form_start", { page: source.toString() });
    }
    const fields = STEP_FIELDS[step];
    const valid = await trigger(fields);
    if (valid) {
      setStep((s) => Math.min(s + 1, STEPS.length - 1));
    } else {
      track("enquiry_form_validation_error", { step: steps[step - firstStep] });
    }
  };

  const goBack = () => setStep((s) => Math.max(s - 1, firstStep));

  const onSubmit = (formValues: EnquiryFormValues) => {
    const text = enquiryMessage(formValues, source, campaignText(campaign));
    const whatsapp = whatsappLink(text);
    const product = productForInterest(Number(formValues.productInterestedIn) as ProductInterest);
    const subject = `${product ? `${product.name} demo inquiry` : "Inquiry"} from ${formValues.fullName.trim()}`;
    const mailto = `mailto:${COMPANY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    const productKey = productAnalyticsKey(Number(formValues.productInterestedIn) as ProductInterest);
    track("enquiry_form_submitted", { product: productKey });

    // Send it to us in the background; WhatsApp must not wait for it (pop-up blockers).
    const submission = ++submissionRef.current;
    submissionKeyRef.current ??= crypto.randomUUID?.();
    setReceived(false);
    setReference(undefined);
    void submitEnquiry(formValues, source, campaign, submissionKeyRef.current).then((result) => {
      if (submission !== submissionRef.current) return;
      setReceived(result.received);
      setReference(result.reference);
      if (result.apiFailed) track("enquiry_form_failed", { product: productKey, step: "api" });
      if (!result.received) track("enquiry_form_failed", { product: productKey, step: "email_copy", status: result.status ?? 0 });
    });

    window.open(whatsapp, "_blank", "noopener,noreferrer");  // (if the browser blocks it, the button on the next screen opens it)
    setSent({ name: formValues.fullName.trim(), productName: product?.name, whatsapp, mailto });
  };

  if (sent) {
    return (
      <div className="enquiry-confirmation" role="status">
        <div className="enquiry-confirmation-icon" aria-hidden="true">&#10003;</div>
        <Title className="h3">{received ? "All done" : "Almost done"}, {sent.name}!</Title>
        <p className="enquiry-confirmation-thanks">
          Thank you for your interest in {sent.productName ? `${sent.productName} by ${COMPANY_NAME}` : COMPANY_NAME}.
        </p>
        {received ? (
          <>
            {reference && (
              <p>
                Your reference number is <strong>{reference}</strong>.
              </p>
            )}
            <p>
              We have received your inquiry and our team will contact you soon. WhatsApp has also opened with your
              inquiry typed in: <strong>press Send</strong> there if you would like to chat with us right away.
            </p>
            <p className="text-muted">You can also reach us directly:</p>
          </>
        ) : (
          <>
            <p>
              WhatsApp has opened with your inquiry already typed in. <strong>Just press Send</strong> and our team will
              reply to you there.
            </p>
            <p className="text-muted">WhatsApp did not open? Use the button below, or send the same inquiry by email.</p>
          </>
        )}
        {DEMO_BOOKING_URL && (
          <p>
            <a
              href={DEMO_BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
              onClick={() => track("demo_booking_click", { page: "inquiry_confirmation" })}
            >
              <Icon name="calendar" size={16} /> Book a demo time
            </a>
          </p>
        )}
        <div className="ms-confirmation-contacts">
          <a href={sent.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
            <Icon name="whatsapp" size={16} /> Send on WhatsApp
          </a>
          <a href={sent.mailto} className="btn btn-secondary btn-sm">
            <Icon name="mail" size={16} /> Send by Email
          </a>
          <a href={`tel:${COMPANY_PHONE_TEL}`} className="btn btn-secondary btn-sm">
            <Icon name="phone" size={16} /> {COMPANY_PHONE_DISPLAY}
          </a>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ marginTop: "1.25rem" }}
          onClick={() => {
            submissionRef.current++;
            submissionKeyRef.current = undefined;
            setReceived(false);
            setReference(undefined);
            setSent(null);
            setStep(firstStep);
            reset();
          }}
        >
          Submit another inquiry
        </button>
      </div>
    );
  }

  return (
    <form className="ms-form enquiry-form" onSubmit={handleSubmit(onSubmit)} noValidate>
      {(title || subtitle) && (
        <div className="ms-form-head">
          {title && <Title className="h3">{title}</Title>}
          {subtitle && <p className="text-muted">{subtitle}</p>}
        </div>
      )}

      <div className="ms-steps">
        {steps.map((label, displayIndex) => {
          const i = displayIndex + firstStep;
          return (
            <Fragment key={label}>
              <div className={`ms-step ${i === step ? "is-active" : ""} ${i < step ? "is-complete" : ""}`}>
                <div className="ms-step-circle">{i < step ? "✓" : displayIndex + 1}</div>
                <span className="ms-step-label">{label}</span>
              </div>
              {displayIndex < steps.length - 1 && (
                <div className={`ms-step-connector ${i < step ? "is-complete" : ""}`} />
              )}
            </Fragment>
          );
        })}
      </div>

      {/* Honeypot field */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="ms-websiteUrl">Leave this field empty</label>
        <input id="ms-websiteUrl" type="text" tabIndex={-1} autoComplete="off" {...register("websiteUrl")} />
      </div>

      <div className="ms-form-body">
        {step === 0 && (
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label className="form-label">
              Which solution are you interested in?<span className="required">*</span>
            </label>
            <div className="ms-option-grid">
              {PRODUCT_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  className={`ms-option-card ${Number(values.productInterestedIn) === option.value ? "is-selected" : ""}`}
                  onClick={() => setValue("productInterestedIn", String(option.value), { shouldValidate: true })}
                >
                  <Icon name={option.icon} size={22} />
                  <span className="ms-option-card-text">
                    {option.label}
                    {option.sub && <small>{option.sub}</small>}
                  </span>
                </button>
              ))}
            </div>
            {errors.productInterestedIn && <span className="form-error">{errors.productInterestedIn.message}</span>}
          </div>
        )}

        {step === 1 && (
          <>
            <div className="form-field">
              <label className="form-label" htmlFor="organizationName">Society / Institute Name</label>
              <input id="organizationName" className={`form-input ${errors.organizationName ? "has-error" : ""}`} autoComplete="organization" maxLength={MAX_LENGTH.organizationName} {...register("organizationName")} />
              {errors.organizationName && <span className="form-error">{errors.organizationName.message}</span>}
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="organizationType">Organization Type</label>
                <select id="organizationType" className="form-select" {...register("organizationType")}>
                  <option value="">Select type (optional)</option>
                  {ORGANIZATION_TYPE_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="city">City</label>
                <input id="city" className={`form-input ${errors.city ? "has-error" : ""}`} autoComplete="address-level2" maxLength={MAX_LENGTH.city} {...register("city")} />
                {errors.city && <span className="form-error">{errors.city.message}</span>}
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="form-field">
              <label className="form-label" htmlFor="fullName">
                Full Name<span className="required">*</span>
              </label>
              <input id="fullName" className={`form-input ${errors.fullName ? "has-error" : ""}`} autoComplete="name" maxLength={MAX_LENGTH.fullName} {...register("fullName")} />
              {errors.fullName && <span className="form-error">{errors.fullName.message}</span>}
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="mobileNumber">
                  Mobile Number<span className="required">*</span>
                </label>
                <input
                  id="mobileNumber"
                  className={`form-input ${errors.mobileNumber ? "has-error" : ""}`}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="98765 43210"
                  {...register("mobileNumber")}
                />
                {errors.mobileNumber && <span className="form-error">{errors.mobileNumber.message}</span>}
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="email">Email Address</label>
                <input
                  id="email"
                  className={`form-input ${errors.email ? "has-error" : ""}`}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  {...register("email")}
                />
                {errors.email && <span className="form-error">{errors.email.message}</span>}
              </div>
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="preferredContactMethod">Preferred Contact Method</label>
              <select id="preferredContactMethod" className="form-select" {...register("preferredContactMethod")}>
                <option value="">No preference</option>
                <option value={PreferredContactMethod.Phone}>Phone Call</option>
                <option value={PreferredContactMethod.Email}>Email</option>
                <option value={PreferredContactMethod.WhatsApp}>WhatsApp</option>
              </select>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="form-field">
              <label className="form-label" htmlFor="message">Your Requirements</label>
              <textarea id="message" className={`form-textarea ${errors.message ? "has-error" : ""}`} maxLength={MAX_LENGTH.message} {...register("message")} />
              {errors.message && <span className="form-error">{errors.message.message}</span>}
            </div>

            <div className="ms-review-section">
              <ReviewTitle className="ms-review-title">Review Your Inquiry</ReviewTitle>
              <dl>
                <div className="ms-review-row">
                  <dt>Product</dt>
                  <dd>{PRODUCT_INTEREST_LABELS[Number(values.productInterestedIn) as ProductInterest]}</dd>
                </div>
                <div className="ms-review-row">
                  <dt>Organization</dt>
                  <dd>{values.organizationName || "—"}</dd>
                </div>
                {values.organizationType && (
                  <div className="ms-review-row">
                    <dt>Type</dt>
                    <dd>{values.organizationType}</dd>
                  </div>
                )}
                <div className="ms-review-row">
                  <dt>City</dt>
                  <dd>{values.city || "—"}</dd>
                </div>
                <div className="ms-review-row">
                  <dt>Name</dt>
                  <dd>{values.fullName || "—"}</dd>
                </div>
                <div className="ms-review-row">
                  <dt>Mobile</dt>
                  <dd>{values.mobileNumber || "—"}</dd>
                </div>
                {values.email && (
                  <div className="ms-review-row">
                    <dt>Email</dt>
                    <dd>{values.email}</dd>
                  </div>
                )}
                <div className="ms-review-row">
                  <dt>Preferred Contact</dt>
                  <dd>
                    {values.preferredContactMethod !== undefined && values.preferredContactMethod !== ""
                      ? CONTACT_METHOD_LABELS[Number(values.preferredContactMethod) as PreferredContactMethod]
                      : "No preference"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="form-field">
              <div className="form-checkbox-row">
                <input id="consentAccepted" type="checkbox" {...register("consentAccepted")} />
                <label htmlFor="consentAccepted" className="form-hint">
                  I agree to the{" "}
                  <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy Policy</Link>{" "}
                  and consent to being contacted regarding my inquiry.<span className="required">*</span>
                </label>
              </div>
              {errors.consentAccepted && <span className="form-error">{errors.consentAccepted.message}</span>}
            </div>
            <p className="form-hint" style={{ marginBottom: 0 }}>
              The button opens WhatsApp with your inquiry typed in. Just press Send to reach us.
            </p>
          </>
        )}
      </div>

      <div className="ms-form-actions">
        {step > firstStep && (
          <button type="button" className="btn btn-secondary" onClick={goBack}>
            Back
          </button>
        )}
        {step < STEPS.length - 1 && (
          <button type="button" className="btn btn-primary btn-block" onClick={goNext}>
            Next
          </button>
        )}
        {step === STEPS.length - 1 && (
          <button type="submit" className="btn btn-primary btn-block">
            <Icon name="whatsapp" size={18} /> Send on WhatsApp
          </button>
        )}
      </div>
    </form>
  );
}
