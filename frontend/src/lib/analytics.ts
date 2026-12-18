import { inject, track as vercelTrack } from "@vercel/analytics";

/**
 * Privacy-conscious event tracking.
 *
 * Production uses Vercel Web Analytics (no cookies), switched on by
 * VITE_ENABLE_ANALYTICS=true at build time once Web Analytics is enabled for
 * the Vercel project; see docs/ANALYTICS.md. Without that flag nothing is
 * sent anywhere and `track()` only logs to the browser console in development,
 * so you can check events fire at the right moments.
 *
 * HARD RULE: never pass names, phone numbers, email addresses, enquiry
 * messages, or any other personal data as event properties. Every call
 * site in this codebase should only ever pass category/product/page-level
 * context (e.g. "society", "home_page"), never user-entered free text.
 */

export type AnalyticsEvent =
  | "product_page_view"
  | "demo_cta_click"
  | "contact_cta_click"
  | "pricing_cta_click"
  | "enquiry_form_start"
  | "enquiry_form_validation_error"
  | "enquiry_form_submitted"
  | "enquiry_form_failed"
  | "whatsapp_click"
  | "demo_booking_click"
  | "phone_click"
  | "social_click"
  | "product_screen_open"
  | "demo_video_click"
  | "demo_interaction"
  | "solution_finder_completed"
  | "requirements_checklist_submitted";

export interface AnalyticsProperties {
  product?: "society" | "education" | "custom" | "other";
  page?: string;
  step?: string;
  [key: string]: string | number | boolean | undefined;
}

type AnalyticsSink = (event: AnalyticsEvent, properties?: AnalyticsProperties) => void;

// Swap this for a real provider call (gtag, plausible, etc.) once one is
// configured — see docs/ANALYTICS.md. Keep the PII rule above in mind when
// wiring up the real sink: forward only what's passed in here, and audit
// call sites if you ever add a new property key.
const noopSink: AnalyticsSink = (event, properties) => {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.debug("[analytics]", event, properties ?? {});
  }
};

let activeSink: AnalyticsSink = noopSink;

/** Allows a real provider integration to be plugged in from one place later. */
export function setAnalyticsSink(sink: AnalyticsSink) {
  activeSink = sink;
}

/**
 * Starts Vercel Web Analytics (page views, plus the events above as custom
 * events) when the build has VITE_ENABLE_ANALYTICS=true. Called once at startup.
 */
export function startAnalytics() {
  if (import.meta.env.VITE_ENABLE_ANALYTICS !== "true") return;
  inject({
    // The admin area is internal: keep it out of the visitor statistics.
    beforeSend: (event) => (new URL(event.url).pathname.startsWith("/admin") ? null : event),
  });
  setAnalyticsSink((event, properties) => vercelTrack(event, properties));
}

export function track(event: AnalyticsEvent, properties?: AnalyticsProperties) {
  try {
    activeSink(event, properties);
  } catch {
    // Analytics must never break the actual user flow.
  }
}
