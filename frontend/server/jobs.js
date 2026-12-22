// @ts-check
import { removeOldContactViews } from "./contactViews.js";
import { anonymiseClosedBefore } from "./enquiries.js";
import { sendDueEmails } from "./outbox.js";
import { removeExpiredLimits } from "./rateLimit.js";

/**
 * Work that is due now: emails to send again and old details to remove. Called by the Uptime
 * workflow every 15 minutes and by Vercel once a day (see vercel.json). Calling it more often does
 * no harm, because it only does what is due.
 */
export async function runJobs() {
  await sendDueEmails();
  await removeExpiredLimits();
  await removeOldContactViews();
  // Off until the owner has chosen how long to keep the details of closed inquiries.
  const months = Number(process.env.RETENTION_MONTHS || 0);
  if (Number.isInteger(months) && months > 0) {
    const cutoff = new Date();
    cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
    const removed = await anonymiseClosedBefore(cutoff);
    if (removed) console.info(`Removed the personal details of ${removed} old closed inquiries.`);
  }
}
