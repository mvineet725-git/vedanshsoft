// @ts-check
// Same rules as the form (src/lib/validation.ts) and api/inquiry.js.
const INDIAN_MOBILE = /^(?:\+?91)?([6-9]\d{9})$/;
const INTERNATIONAL_MOBILE = /^\+[1-9]\d{7,14}$/;

/**
 * One format for each number, so "+91 98765 43210", "09876543210" and "9876543210" are the same
 * person: +91XXXXXXXXXX for India, +digits for other countries. Null when it is not a valid number.
 * @param {string} raw
 */
export function normalizePhone(raw) {
  const cleaned = raw.replace(/[\s().\-\u2010-\u2015\u200e\u200f\u202a-\u202e]/g, "").replace(/^0(?=[6-9]\d{9}$)/, "");
  const indian = INDIAN_MOBILE.exec(cleaned);
  if (indian) return `+91${indian[1]}`;
  return INTERNATIONAL_MOBILE.test(cleaned) ? cleaned : null;
}
