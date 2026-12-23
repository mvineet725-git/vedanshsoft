// @ts-check
import { createHash } from "node:crypto";
import { isDuplicate, query } from "./db.js";
import { HttpError, clientIp } from "./http.js";

const DAY = 24 * 60;

/** How often something may happen, and in how many minutes. */
export const LIMITS = {
  // One visitor's address
  enquiry: { max: 5, minutes: 10 },
  enquiriesPerDay: { max: 20, minutes: DAY },
  signIn: { max: 10, minutes: 15 },
  confirmation: { max: 20, minutes: 10 },
  jobs: { max: 20, minutes: 10 },
  // One account: from one address, and from all addresses where it never signed in before
  password: { max: 5, minutes: 15 },
  passwordElsewhere: { max: 100, minutes: DAY },
  // Emails: confirmations for one email address, and inquiries for the whole site. An inquiry can
  // mean two emails, and Gmail blocks the mailbox at about 500 a day.
  confirmationEmail: { max: 1, minutes: DAY },
  notifiedEnquiries: { max: 150, minutes: DAY },
  tooManyEmail: { max: 1, minutes: DAY },
  // Not limits, but remembered in the same way: from which addresses an account signed in, and which
  // sessions were ended with Log Out (for longer than a session lasts)
  knownAddress: { max: Infinity, minutes: 90 * DAY },
  endedSession: { max: Infinity, minutes: DAY },
};

export const keyOf = (/** @type {string} */ name, /** @type {string} */ who) =>
  createHash("sha256").update(`${name}|${process.env.JWT_SECRET ?? ""}|${who}`).digest("hex");

/**
 * Counts one more use, in one step in the database, so requests sent at the same moment all count.
 * @param {keyof typeof LIMITS} name
 * @param {string} who
 * @returns {Promise<{ allowed: boolean, seconds: number }>} seconds: how long until it is allowed again
 */
export async function countUse(name, who) {
  const { max, minutes } = LIMITS[name];
  const now = new Date();
  const params = { key: keyOf(name, who), now, expires: new Date(now.getTime() + minutes * 60_000) };
  const count = async () =>
    (
      await query(
        `UPDATE RateLimits
         SET Hits = CASE WHEN ExpiresAt <= @now THEN 1 ELSE Hits + 1 END,
             ExpiresAt = CASE WHEN ExpiresAt <= @now THEN @expires ELSE ExpiresAt END
         OUTPUT inserted.Hits AS hits, inserted.ExpiresAt AS expiresAt
         WHERE LimitKey = CAST(@key AS char(64));`,
        params
      )
    )[0];

  let entry = await count();
  if (!entry) {
    try {
      await query("INSERT INTO RateLimits (LimitKey, Hits, ExpiresAt) VALUES (@key, 1, @expires);", params);
      return { allowed: true, seconds: 0 };
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      entry = await count(); // another request was first
    }
  }
  if (!entry || entry.hits <= max) return { allowed: true, seconds: 0 };
  return { allowed: false, seconds: Math.max(1, Math.ceil((entry.expiresAt.getTime() - now.getTime()) / 1000)) };
}

/** True when this was counted before and that count has not run out. */
export async function isCounted(/** @type {keyof typeof LIMITS} */ name, /** @type {string} */ who) {
  const found = await query("SELECT Hits AS hits FROM RateLimits WHERE LimitKey = CAST(@key AS char(64)) AND ExpiresAt > @now;", {
    key: keyOf(name, who),
    now: new Date(),
  });
  return found.length > 0;
}

/** Starts the count again, for example after the right password. */
export async function forgetUses(/** @type {keyof typeof LIMITS} */ name, /** @type {string} */ who) {
  await query("DELETE FROM RateLimits WHERE LimitKey = CAST(@key AS char(64));", { key: keyOf(name, who) });
}

/** Counts one more use and refuses it (429) when there were too many. */
export async function limitFor(/** @type {keyof typeof LIMITS} */ name, /** @type {string} */ who) {
  const { allowed, seconds } = await countUse(name, who);
  if (!allowed) {
    throw new HttpError(429, { message: "Too many attempts. Please try again later." }, { "Retry-After": String(seconds) });
  }
}

/** The same for the address that sends this request. */
export const limit = (/** @type {Request} */ request, /** @type {keyof typeof LIMITS} */ name) => limitFor(name, clientIp(request));

export async function removeExpiredLimits() {
  await query("DELETE FROM RateLimits WHERE ExpiresAt < @now;", { now: new Date() });
}
