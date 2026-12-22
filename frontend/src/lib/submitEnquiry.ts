import { api } from "./api";
import { PRIVACY_POLICY_DATE } from "./constants";
import { sendInquiryCopy } from "./inquiryCopy";
import type { EnquiryFormValues } from "./validation";
import type {
  CreateEnquiryRequest,
  EnquiryConfirmationResponse,
  EnquirySource,
  PreferredContactMethod,
  ProductInterest,
} from "../types/enquiry";

/**
 * Whether inquiries are saved in the backend's database. Off until the API is hosted; switch it
 * on with VITE_ENQUIRY_API=true (see PRODUCTION_LAUNCH_CHECKLIST.md). It also changes what the
 * privacy policy says about storage.
 */
export const ENQUIRY_API_ENABLED = import.meta.env.VITE_ENQUIRY_API === "true";

const API_TIMEOUT_MS = 10_000;
const MAX_UTM_CHARS = 100; // same limit as the API: tracking text must never cost us the inquiry

export interface Campaign {
  campaign?: string | null;
  source?: string | null;
  medium?: string | null;
}

/** One readable line for the email and WhatsApp message, or undefined when there is no campaign. */
export function campaignText({ campaign, source, medium }: Campaign): string | undefined {
  return [campaign, source && `source: ${source}`, medium && `medium: ${medium}`].filter(Boolean).join(", ") || undefined;
}

export interface SubmitResult {
  received: boolean;
  /** The reference number, when the inquiry was saved in the database. */
  reference?: string;
  status?: number;
  /** The API is switched on but did not answer, so the emailed copy was used instead. */
  apiFailed?: boolean;
}

/**
 * Saves the inquiry through the API, which also emails us. When the API is off or not working,
 * the /api/inquiry function emails it instead, so exactly one of them normally tells us. (If the
 * API answers too late we may get both: better twice than not at all.) Never throws.
 */
export async function submitEnquiry(
  values: EnquiryFormValues,
  source: EnquirySource,
  campaign: Campaign,
  submissionKey?: string,
  apiEnabled = ENQUIRY_API_ENABLED
): Promise<SubmitResult> {
  if (apiEnabled) {
    try {
      const saved = await api.post<EnquiryConfirmationResponse>("/api/enquiries", toRequest(values, source, campaign, submissionKey), false, {
        // Finish sending even if the visitor switches to the WhatsApp app straight away.
        keepalive: true,
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      });
      if (saved?.enquiryReferenceNumber) return { received: true, reference: saved.enquiryReferenceNumber };
    } catch {
      // Fall through to the emailed copy.
    }
  }
  const copy = await sendInquiryCopy(values, source, campaignText(campaign));
  return apiEnabled ? { ...copy, apiFailed: true } : copy;
}

function toRequest(v: EnquiryFormValues, source: EnquirySource, campaign: Campaign, submissionKey?: string): CreateEnquiryRequest {
  const contact = v.preferredContactMethod;
  const utm = (value?: string | null) => value?.trim().slice(0, MAX_UTM_CHARS) || undefined;
  return {
    fullName: v.fullName,
    mobileNumber: v.mobileNumber,
    email: v.email || undefined,
    organizationName: v.organizationName || undefined,
    organizationType: v.organizationType || undefined,
    city: v.city || undefined,
    productInterestedIn: Number(v.productInterestedIn) as ProductInterest,
    preferredContactMethod: contact ? (Number(contact) as PreferredContactMethod) : undefined,
    message: v.message || undefined,
    consentAccepted: v.consentAccepted === true,
    privacyPolicyVersion: PRIVACY_POLICY_DATE,
    enquirySource: source,
    utmCampaign: utm(campaign.campaign),
    utmSource: utm(campaign.source),
    utmMedium: utm(campaign.medium),
    submissionKey,
    websiteUrl: v.websiteUrl || undefined,
  };
}
