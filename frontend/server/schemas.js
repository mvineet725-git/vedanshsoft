// @ts-check
// What each request may contain. The messages are shown on the form and the admin screens.
import { z } from "zod";
import { CLOSED_REASONS, CONTACT_METHODS, PRODUCTS, ROLES, SOURCES, STATUSES } from "./enums.js";
import { normalizePhone } from "./phone.js";

const EMAIL = /^[^\s@<>()[\]",;:\\]+@[^\s@<>()[\]",;:\\]+\.[^\s@<>()[\]",;:\\]+$/;

const tooLong = (/** @type {number} */ max) => `Please shorten this to ${max} characters or fewer.`;
/** One line of text; line breaks would let a visitor add lines of their own to our emails. */
const line = (/** @type {number} */ max, message = "This field is required.") =>
  z
    .string(message)
    .max(max, tooLong(max))
    // oxlint-disable-next-line no-control-regex -- removing control characters is the point
    .transform((value) => value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim());
const requiredLine = (/** @type {number} */ max, /** @type {string} */ message) => line(max, message).refine((v) => v !== "", message);
/** Optional text: missing, null and blank all become null. */
const optionalLine = (/** @type {number} */ max) => line(max).nullish().transform((v) => v || null);
const choice = (/** @type {readonly unknown[]} */ values, /** @type {string} */ message) =>
  z.number(message).int(message).min(0, message).max(values.length - 1, message);
const email = requiredLine(254, "Enter a valid email address.").refine((v) => EMAIL.test(v), "Enter a valid email address.");
/** Any text; the rules for a new password are in passwords.js. */
const anyPassword = z.string("Enter a password.").min(1, "Enter a password.").max(128, tooLong(128));
const version = z.number().int().nullish();

const CONSENT = "You must accept the privacy policy to continue.";
const PRODUCT = "Please select the product you are interested in.";
const PHONE = "Enter a valid 10-digit Indian mobile number or a valid international number with country code.";

export const enquirySchema = z.object({
  fullName: requiredLine(120, "Full name is required."),
  mobileNumber: z
    .string("Mobile number is required.")
    .max(40, PHONE)
    .transform((value, context) => {
      const normalized = normalizePhone(value);
      if (normalized) return normalized;
      context.addIssue({ code: "custom", message: value.trim() ? PHONE : "Mobile number is required." });
      return z.NEVER;
    }),
  email: optionalLine(254).refine((v) => v === null || EMAIL.test(v), "Enter a valid email address."),
  organizationName: optionalLine(150),
  organizationType: optionalLine(80),
  city: optionalLine(100),
  productInterestedIn: choice(PRODUCTS, PRODUCT),
  preferredContactMethod: choice(CONTACT_METHODS, "Please select a valid contact method.").nullish(),
  message: z
    .string()
    .max(2000, tooLong(2000))
    .nullish()
    .transform((value) => value?.trim() || null),
  consentAccepted: z.literal(true, CONSENT),
  enquirySource: choice(SOURCES, "Unknown inquiry source.").default(0),
  utmSource: optionalLine(100),
  utmMedium: optionalLine(100),
  utmCampaign: optionalLine(100),
  privacyPolicyVersion: optionalLine(20),
  submissionKey: z.guid().nullish(),
  /** Hidden from people; only bots fill it in. */
  websiteUrl: z.string().nullish(),
});

export const statusSchema = z.object({
  status: choice(STATUSES, "Unknown status."),
  closedReason: choice(CLOSED_REASONS, "Unknown closing reason.").nullish(),
  version,
});

export const followUpSchema = z.object({
  /** A calendar date in India, or null to clear it. Leaving it out is a mistake, not a request to clear. */
  nextFollowUpDate: z.iso.date("Enter a valid date.").nullable(),
  version,
});

export const noteSchema = z.object({
  note: z
    .string("Note text is required.")
    .max(2000, tooLong(2000))
    .transform((v) => v.trim())
    .refine((v) => v !== "", "Note text is required."),
});

export const loginSchema = z.object({ email, password: anyPassword });
export const changePasswordSchema = z.object({ currentPassword: anyPassword, newPassword: anyPassword });
export const resetPasswordSchema = z.object({ newPassword: anyPassword });
export const createUserSchema = z.object({
  email,
  displayName: requiredLine(120, "Enter a name."),
  role: z.enum(ROLES, "The role must be Admin or Staff."),
  password: anyPassword,
});

/** A number in the address, such as ?status=1. Missing and empty mean "all". */
const filter = z
  .string()
  .regex(/^\d{1,4}$/)
  .transform(Number)
  .optional();
const moment = z.coerce.date().optional();
export const searchSchema = z.object({
  search: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  product: filter,
  status: filter,
  source: filter,
  fromDate: moment,
  toDate: moment,
  page: z.coerce.number().int().catch(1).transform((v) => Math.min(Math.max(v, 1), 1_000_000)),
  pageSize: z.coerce.number().int().catch(20).transform((v) => Math.min(Math.max(v, 1), 100)),
});
