// @ts-check
/**
 * POST /api/inquiry (Vercel Function)
 *
 * Emails a copy of every website inquiry to the business inbox, so an inquiry reaches us
 * even when the visitor fills in the form but never presses Send in WhatsApp. The browser
 * still opens WhatsApp exactly as before; this runs alongside it and never blocks it.
 *
 * Settings (Vercel > Project > Settings > Environment Variables, then redeploy):
 *   GMAIL_APP_PASSWORD  Required. A Google "App password" (16 letters) for GMAIL_USER, never the account password.
 *   GMAIL_USER          Optional. The Gmail account that sends the copy. Default: vedanshsoft@gmail.com
 *   INQUIRY_NOTIFY_TO   Optional. Where the copies go. Default: GMAIL_USER
 *   SMTP_HOST/SMTP_PORT Optional. Default smtp.gmail.com:465. Only for testing against another server.
 * Without an app password the function answers 503 and sends nothing.
 *
 * A temporary mail failure is tried once more. inquiry-health.js reports when email is broken.
 *
 * Only the business inbox is ever emailed, never an address the visitor typed in, so this
 * endpoint cannot be used to send email to anyone else. Visitor details are never logged.
 */
import { z } from "zod";
import { mediaType } from "../server/http.js";
import { createMailer, mailSettings, sendWithRetry } from "../server/mail.js";

// Display names, matching src/lib/products.ts and src/types/enquiry.ts. The product names
// are final (see PRODUCT_BRANDING_GUIDELINES.md); the numbers are the stored enum values.
const PRODUCTS = [
  { name: "SocietySphere", category: "Society Management System", demo: true },
  { name: "EducationSphere", category: "Education Management System", demo: true },
  { name: "Custom Software Development", category: "", demo: false },
  { name: "Other Inquiry", category: "", demo: false },
];
const CONTACT_METHODS = ["Phone Call", "Email", "WhatsApp"];
const SOURCES = ["Website", "Contact Page", "SocietySphere Page", "EducationSphere Page", "Home Page", "Other"];

const MAX_BODY_CHARS = 16_000;
const MAX_CAMPAIGN_CHARS = 200;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const DAY_MS = 24 * 60 * 60 * 1000;
const RATE_MAX_PER_DAY = 20;
const TOTAL_MAX_PER_DAY = 100; // for all visitors together: Gmail blocks the mailbox at about 500 a day

// Same rules as the form (src/lib/validation.ts).
const INDIAN_MOBILE = /^(\+?91)?[6-9]\d{9}$/;
const INTERNATIONAL_MOBILE = /^\+[1-9]\d{7,14}$/;
const EMAIL = /^[^\s@<>()[\]",;:\\]+@[^\s@<>()[\]",;:\\]+\.[^\s@<>()[\]",;:\\]+$/;

/** One line of visitor text: control characters and line breaks become single spaces. */
function oneLine(/** @type {string | undefined} */ value) {
  // oxlint-disable-next-line no-control-regex -- removing control characters is the point
  return (value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
}

/** The number without separators or a leading 0. Same rules as cleanMobile in src/lib/validation.ts. */
function cleanMobile(/** @type {string} */ value) {
  return value.replace(/[\s().\-\u2010-\u2015\u200e\u200f\u202a-\u202e]/g, "").replace(/^0(?=[6-9]\d{9}$)/, "");
}

/** Free text: keeps line breaks, drops other control characters and runs of blank lines. */
function multiLine(/** @type {string | undefined} */ value) {
  return (value ?? "")
    .replace(/\r\n?/g, "\n")
    // oxlint-disable-next-line no-control-regex -- removing control characters is the point
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const optionalLine = (/** @type {number} */ max) => z.string().max(max).optional().transform(oneLine);

const inquirySchema = z.object({
  productInterestedIn: z.number().int().min(0).max(PRODUCTS.length - 1),
  organizationName: optionalLine(150),
  organizationType: optionalLine(80),
  city: optionalLine(100),
  fullName: z.string().max(120).transform(oneLine).refine((v) => v.length >= 2, "fullName"),
  mobileNumber: z
    .string()
    .max(40)
    .transform((value) => cleanMobile(oneLine(value)))
    .refine((v) => INDIAN_MOBILE.test(v) || INTERNATIONAL_MOBILE.test(v), "mobileNumber"),
  email: optionalLine(254).refine((v) => v === "" || EMAIL.test(v), "email"),
  preferredContactMethod: z.number().int().min(0).max(CONTACT_METHODS.length - 1).nullable().optional(),
  message: z.string().max(2000).optional().transform(multiLine),
  consentAccepted: z.literal(true),
  source: z.number().int().min(0).max(SOURCES.length - 1).optional(),
  // Tracking text only: shorten or drop it, but never lose an inquiry because of it.
  campaign: z.string().optional().catch("").transform((value) => oneLine(value).slice(0, MAX_CAMPAIGN_CHARS)),
});

/** @typedef {z.infer<typeof inquirySchema>} Inquiry */

/** @type {Map<string, number[]>} */
const recentByIp = new Map();

/**
 * Best-effort limit of RATE_MAX inquiries per IP per window, and RATE_MAX_PER_DAY per day. It only
 * counts within one function instance, so it slows down floods without being a hard guarantee.
 */
function isRateLimited(/** @type {string} */ ip, /** @type {number} */ now) {
  const today = (recentByIp.get(ip) ?? []).filter((time) => now - time < DAY_MS);
  const limited = today.length >= RATE_MAX_PER_DAY || today.filter((time) => now - time < RATE_WINDOW_MS).length >= RATE_MAX;
  if (!limited) today.push(now);
  if (recentByIp.size > 5_000) recentByIp.clear();
  recentByIp.set(ip, today);
  return limited;
}

/** @type {number[]} When this function instance sent its emails of the last 24 hours. */
let sentEmails = [];

/** Counts one more email, unless this function instance has sent TOTAL_MAX_PER_DAY already. */
function isDailyTotalReached(/** @type {number} */ now) {
  sentEmails = sentEmails.filter((time) => now - time < DAY_MS);
  if (sentEmails.length >= TOTAL_MAX_PER_DAY) return true;
  sentEmails.push(now);
  return false;
}

function json(/** @type {number} */ status, /** @type {Record<string, unknown>} */ body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders },
  });
}

/** Browsers send Origin on every POST; it must be this same site. */
function isSameOrigin(/** @type {Request} */ request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function clientIp(/** @type {Request} */ request) {
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/** Digits for wa.me and tel: links; a bare 10-digit Indian number gets the 91 country code. */
function internationalDigits(/** @type {string} */ mobile) {
  const digits = mobile.replace(/\D/g, "");
  return /^[6-9]\d{9}$/.test(digits) ? `91${digits}` : digits;
}

/** @param {Inquiry} inquiry */
function composeEmail(inquiry, receivedAt = new Date()) {
  const product = PRODUCTS[inquiry.productInterestedIn];
  const subject = `[Website] ${product.demo ? `${product.name} demo inquiry` : "Inquiry"} from ${inquiry.fullName}`;
  const field = (/** @type {string} */ label, /** @type {string | undefined} */ value) =>
    value ? `${label}: ${value}` : null;
  const contact =
    inquiry.preferredContactMethod === null || inquiry.preferredContactMethod === undefined
      ? ""
      : CONTACT_METHODS[inquiry.preferredContactMethod];
  const digits = internationalDigits(inquiry.mobileNumber);
  const when = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(receivedAt);
  const sourceLabel = SOURCES[inquiry.source ?? 0];

  const text = [
    `New inquiry from www.vedanshsoft.com (${product.demo ? `${product.name} demo request` : product.name})`,
    "",
    field("Product", product.name),
    field("Category", product.category),
    field("Organization", inquiry.organizationName),
    field("Type", inquiry.organizationType),
    field("City", inquiry.city),
    field("Name", inquiry.fullName),
    field("Mobile", inquiry.mobileNumber),
    field("Email", inquiry.email),
    field("Preferred contact", contact),
    inquiry.message ? `Requirements:\n${inquiry.message}` : null,
    field("Campaign", inquiry.campaign),
    "",
    "Reply quickly:",
    `  WhatsApp: https://wa.me/${digits}`,
    `  Call: tel:+${digits}`,
    inquiry.email ? `  Email: reply to this email (it goes to ${inquiry.email})` : null,
    "",
    `Received ${when} IST from the ${sourceLabel} form. The visitor was also shown a pre-filled WhatsApp`,
    "message; if they pressed Send, the same inquiry is in WhatsApp too.",
  ]
    .filter((line) => line !== null)
    .join("\n");

  return { subject, text };
}

/** @param {Request} request */
export async function POST(request) {
  if (!isSameOrigin(request)) return json(403, { ok: false, error: "forbidden" });
  if (mediaType(request) !== "application/json") {
    return json(415, { ok: false, error: "unsupported_media_type" });
  }

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_CHARS) {
    return json(413, { ok: false, error: "too_large" });
  }
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) return json(413, { ok: false, error: "too_large" });
  if (isRateLimited(clientIp(request), Date.now())) {
    return json(429, { ok: false, error: "too_many_requests" }, { "Retry-After": "600" });
  }

  /** @type {unknown} */
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "invalid_json" });
  }

  // Honeypot: people never see this field; bots that fill it get a quiet "ok" and nothing is sent.
  if (body && typeof body === "object" && "websiteUrl" in body && body.websiteUrl) {
    return json(200, { ok: true });
  }

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0] ?? "body")))];
    return json(400, { ok: false, error: "invalid", fields });
  }

  const settings = mailSettings();
  if (!settings) return json(503, { ok: false, error: "not_configured" });

  if (isDailyTotalReached(Date.now())) {
    console.error(`CRITICAL: ${TOTAL_MAX_PER_DAY} inquiry emails in 24 hours, so no more are sent. Someone may be flooding the form.`);
    return json(429, { ok: false, error: "too_many_requests" }, { "Retry-After": "3600" });
  }

  const { subject, text } = composeEmail(parsed.data);
  try {
    await sendWithRetry(createMailer(settings), {
      from: { name: "Vedansh Software Services Website", address: settings.user },
      to: settings.notifyTo,
      replyTo: parsed.data.email || undefined,
      subject,
      text,
    });
  } catch (error) {
    // Log only the failure reason: never the visitor's details.
    console.error("Inquiry email could not be sent:", error instanceof Error ? error.message : String(error));
    return json(502, { ok: false, error: "send_failed" });
  }

  return json(200, { ok: true });
}

export function GET() {
  return json(405, { ok: false, error: "method_not_allowed" }, { Allow: "POST" });
}
