// @ts-check
// The two emails for each saved inquiry. Names as in PRODUCT_BRANDING_GUIDELINES.md.
import { CONTACT_METHODS, PRODUCTS, SOURCES } from "./enums.js";

const COMPANY = "Vedansh Software Services";
const CONTACT_PHONE = "+91 91724 76575";
const CONTACT_EMAIL = "vedanshsoft@gmail.com";

/**
 * @typedef {object} EnquiryForEmail
 * @property {string} reference
 * @property {string} fullName
 * @property {string} mobileNumber
 * @property {string | null} email
 * @property {string | null} organizationName
 * @property {string | null} city
 * @property {number} product
 * @property {number | null} contactMethod
 * @property {string | null} message
 * @property {number} source
 * @property {Date} createdAt
 */

/** @param {EnquiryForEmail} enquiry */
export function ownerEmail(enquiry) {
  const product = PRODUCTS[enquiry.product];
  const submitted = enquiry.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  return {
    subject: `New Inquiry [${enquiry.reference}] - ${product.name}`,
    text: `A new inquiry has been submitted on the ${COMPANY} website.

Reference Number: ${enquiry.reference}
Name: ${enquiry.fullName}
Mobile: ${enquiry.mobileNumber}
Email: ${enquiry.email ?? "Not provided"}
Organization: ${enquiry.organizationName ?? "Not provided"}
City: ${enquiry.city ?? "Not provided"}
Product: ${product.fullName}
Preferred Contact Method: ${enquiry.contactMethod === null ? "Not specified" : CONTACT_METHODS[enquiry.contactMethod]}
Message: ${enquiry.message ?? "(none)"}
Submitted: ${submitted} IST
Source: ${SOURCES[enquiry.source]}
`,
  };
}

/** @param {EnquiryForEmail} enquiry */
export function visitorEmail(enquiry) {
  const product = PRODUCTS[enquiry.product];
  return {
    subject: `We received your ${product.branded ? `${product.name} ` : ""}inquiry - Reference ${enquiry.reference}`,
    // Never repeat what was typed in the form: someone else may have entered this address.
    text: `Hello,

Thank you for your interest in ${product.branded ? `${product.name} by ${COMPANY}` : COMPANY}. We have received your inquiry
regarding ${product.fullName} and our team will contact you shortly.

Your inquiry reference number is: ${enquiry.reference}

If you have any urgent questions, you can reach us at:
Phone: ${CONTACT_PHONE}
Email: ${CONTACT_EMAIL}

Regards,
${COMPANY}
`,
  };
}
