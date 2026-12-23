import { z } from "zod";

// The site's security policy forbids turning text into code. Zod would try it once, and the browser would report that.
z.config({ jitless: true });

const indianMobileRegex = /^(\+?91)?[6-9]\d{9}$/;
const internationalRegex = /^\+[1-9]\d{7,14}$/;

/**
 * The number without the separators people type or paste (spaces, dots, brackets, hyphens and the
 * invisible direction marks copied from phone contacts) and without the 0 dialled before a
 * 10-digit Indian mobile number. Same rules as cleanMobile in api/inquiry.js.
 */
export function cleanMobile(value: string): string {
  return value.replace(/[\s().\-\u2010-\u2015\u200e\u200f\u202a-\u202e]/g, "").replace(/^0(?=[6-9]\d{9}$)/, "");
}

/** Longest text the form accepts. The same limits apply in api/inquiry.js and server/schemas.js. */
export const MAX_LENGTH = { fullName: 120, organizationName: 150, city: 100, message: 2000 } as const;

const tooLong = (max: number) => `Please shorten this to ${max} characters or fewer.`;

export const enquiryFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(MAX_LENGTH.fullName, tooLong(MAX_LENGTH.fullName)),
  mobileNumber: z
    .string()
    .trim()
    .transform(cleanMobile)
    .pipe(z.string().min(1, "Mobile number is required."))
    .refine(
      (value) => indianMobileRegex.test(value) || internationalRegex.test(value),
      "Enter a valid 10-digit Indian mobile number or an international number with country code."
    ),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(254)
    .optional()
    .or(z.literal("")),
  organizationName: z.string().trim().max(MAX_LENGTH.organizationName, tooLong(MAX_LENGTH.organizationName)).optional().or(z.literal("")),
  organizationType: z.string().trim().max(80).optional().or(z.literal("")),
  city: z.string().trim().max(MAX_LENGTH.city, tooLong(MAX_LENGTH.city)).optional().or(z.literal("")),
  productInterestedIn: z.string().min(1, "Please select a product."),
  preferredContactMethod: z.string().optional().or(z.literal("")),
  message: z.string().trim().max(MAX_LENGTH.message, tooLong(MAX_LENGTH.message)).optional().or(z.literal("")),
  consentAccepted: z.literal(true, {
    message: "You must accept the privacy policy to continue.",
  }),
  websiteUrl: z.string().max(0).optional().or(z.literal("")),
});

export type EnquiryFormValues = z.infer<typeof enquiryFormSchema>;
