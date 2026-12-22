import type { EnquiryFormValues } from "./validation";
import type { EnquirySource } from "../types/enquiry";

export type InquiryCopyResult = { received: boolean; status?: number };

// Long ad-tracking text must not stop the inquiry; api/inquiry.js keeps the same length.
const MAX_CAMPAIGN_CHARS = 200;

/**
 * Sends the submitted inquiry to the /api/inquiry Vercel Function, which emails a copy to
 * our inbox. The inquiry then reaches us even if the visitor never presses Send in WhatsApp.
 * Never throws: WhatsApp opens whatever happens here.
 */
export async function sendInquiryCopy(
  values: EnquiryFormValues,
  source: EnquirySource,
  campaign?: string
): Promise<InquiryCopyResult> {
  const contact = values.preferredContactMethod;
  const body = {
    productInterestedIn: Number(values.productInterestedIn),
    organizationName: values.organizationName ?? "",
    organizationType: values.organizationType ?? "",
    city: values.city ?? "",
    fullName: values.fullName,
    mobileNumber: values.mobileNumber,
    email: values.email ?? "",
    preferredContactMethod: contact !== undefined && contact !== "" ? Number(contact) : null,
    message: values.message ?? "",
    consentAccepted: values.consentAccepted === true,
    websiteUrl: values.websiteUrl ?? "",
    source,
    campaign: (campaign ?? "").slice(0, MAX_CAMPAIGN_CHARS),
  };
  try {
    const response = await fetch("/api/inquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      // Finish sending even if the visitor switches to the WhatsApp app straight away.
      keepalive: true,
    });
    // Count it as received only when the function itself confirms it ({ ok: true }), not just any
    // 200 response (e.g. the site's HTML page, if the function were ever missing).
    let received = false;
    if (response.ok) {
      try {
        received = ((await response.json()) as { ok?: unknown })?.ok === true;
      } catch {
        received = false;
      }
    }
    return { received, status: response.status };
  } catch {
    return { received: false };
  }
}
