import type { AnalyticsProperties } from "./analytics";
import { COMPANY_NAME } from "./constants";
import { productForInterest } from "./products";
import type { EnquiryFormValues } from "./validation";
import {
  CONTACT_METHOD_LABELS,
  ENQUIRY_SOURCE_LABELS,
  PRODUCT_INTEREST_LABELS,
  ProductInterest,
  type EnquirySource,
  type PreferredContactMethod,
} from "../types/enquiry";

export function productAnalyticsKey(product: ProductInterest): AnalyticsProperties["product"] {
  if (product === ProductInterest.SocietyManagementSoftware) return "society";
  if (product === ProductInterest.EducationManagementSoftware) return "education";
  if (product === ProductInterest.CustomSoftwareDevelopment) return "custom";
  return "other";
}

// The enquiry reaches us two ways: a copy is emailed to our inbox by the /api/inquiry Vercel Function
// (src/lib/inquiryCopy.ts), and the visitor's WhatsApp opens with the enquiry already typed in for them to send.
export function enquiryMessage(v: EnquiryFormValues, source: EnquirySource, campaign?: string): string {
  const line = (label: string, value?: string) => (value && value.trim() ? `${label}: ${value.trim()}` : null);
  const contact =
    v.preferredContactMethod !== undefined && v.preferredContactMethod !== ""
      ? CONTACT_METHOD_LABELS[Number(v.preferredContactMethod) as PreferredContactMethod]
      : undefined;
  const interest = Number(v.productInterestedIn) as ProductInterest;
  const product = productForInterest(interest);
  const opening = product
    ? `Hello ${COMPANY_NAME}, I would like a free demo of ${product.name}.`
    : interest === ProductInterest.CustomSoftwareDevelopment
    ? `Hello ${COMPANY_NAME}, I would like to discuss custom software development.`
    : `Hello ${COMPANY_NAME}, I have an inquiry.`;
  return [
    opening,
    "",
    line("Product", product ? product.name : PRODUCT_INTEREST_LABELS[interest]),
    line("Category", product?.category),
    line("Organization", v.organizationName),
    line("Type", v.organizationType),
    line("City", v.city),
    line("Name", v.fullName),
    line("Mobile", v.mobileNumber),
    line("Email", v.email),
    line("Preferred contact", contact),
    line("Requirements", v.message),
    line("Campaign", campaign),
    "",
    `(Sent from the ${ENQUIRY_SOURCE_LABELS[source] ?? "website"} form on www.vedanshsoft.com)`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}
