// @ts-check
import { createHash } from "node:crypto";
import { isDuplicate, query } from "./db.js";
import { HttpError, clientIp } from "./http.js";

/** How many requests one address may make, and in how many minutes. */
export const LIMITS = {
  enquiry: { max: 5, minutes: 10 },
  signIn: { max: 10, minutes: 15 },
  confirmation: { max: 20, minutes: 10 },
  jobs: { max: 20, minutes: 10 },
};

/**
 * Counts this request and refuses it (429) when the address has made too many.
 * @param {Request} request
 * @param {keyof typeof LIMITS} name
 */
export async function limit(request, name) {
  const { max, minutes } = LIMITS[name];
  const key = createHash("sha256").update(`${name}|${process.env.JWT_SECRET ?? ""}|${clientIp(request)}`).digest("hex");
  const now = new Date();
  const params = { key, now, expires: new Date(now.getTime() + minutes * 60_000) };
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
      return;
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      entry = await count(); // another request of the same address was first
    }
  }
  if (entry && entry.hits > max) {
    const seconds = Math.max(1, Math.ceil((entry.expiresAt.getTime() - now.getTime()) / 1000));
    throw new HttpError(429, { message: "Too many attempts. Please try again in a few minutes." }, { "Retry-After": String(seconds) });
  }
}

export async function removeExpiredLimits() {
  await query("DELETE FROM RateLimits WHERE ExpiresAt < @now;", { now: new Date() });
}
