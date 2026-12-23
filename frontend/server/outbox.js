// @ts-check
/**
 * Emails for saved inquiries: one to us and one to the visitor. The inquiry is saved first, so a
 * mail problem never loses it. Runs after each new inquiry and from /api/jobs, which retries.
 *
 * Several copies of the API can do this at the same time. Each one first claims an inquiry in the
 * database for a few minutes, so an email is not sent twice; a claim left behind by a copy that
 * was stopped simply runs out.
 */
import { query, time } from "./db.js";
import { ownerEmail, tooManyEmail, visitorEmail } from "./emails.js";
import { createMailer, isRefusedAddress, mailSettings } from "./mail.js";
import { countUse, forgetUses, isCounted } from "./rateLimit.js";

const MAX_ATTEMPTS = 5;
const MAX_AGE_HOURS = 48; // after a long outage, an older confirmation would only confuse
const CLAIM_MINUTES = 3; // longer than the function may run (maxDuration in vercel.json)
const TIME_BUDGET_MS = 10_000; // start no new inquiry after this, so the last one can finish

const minutesFrom = (/** @type {Date} */ date, /** @type {number} */ minutes) => new Date(date.getTime() + minutes * 60_000);

/** Reserves the oldest inquiry with an email that is due. */
async function claimNext() {
  const now = new Date();
  const [row] = await query(
    `WITH due AS (
       SELECT TOP (1) * FROM ContactEnquiries WITH (UPDLOCK, READPAST, ROWLOCK)
       WHERE (OwnerNotifiedAt IS NULL OR (Email IS NOT NULL AND VisitorConfirmedAt IS NULL))
         AND AnonymisedAt IS NULL AND NotificationAttempts < @maxAttempts AND CreatedAt >= @oldest
         AND (NextNotificationAttemptAt IS NULL OR NextNotificationAttemptAt <= @now)
       ORDER BY CreatedAt)
     UPDATE due SET LastNotificationAttemptAt = @now, NextNotificationAttemptAt = @claimedUntil
     OUTPUT inserted.EnquiryId AS id, inserted.EnquiryReferenceNumber AS reference, inserted.FullName AS fullName,
       inserted.MobileNumber AS mobileNumber, inserted.Email AS email, inserted.OrganizationName AS organizationName, inserted.City AS city,
       inserted.ProductInterestedIn AS product, inserted.PreferredContactMethod AS contactMethod, inserted.Message AS message,
       inserted.EnquirySource AS source, inserted.CreatedAt AS createdAt, inserted.OwnerNotifiedAt AS ownerNotifiedAt,
       inserted.VisitorConfirmedAt AS visitorConfirmedAt, inserted.NotificationAttempts AS attempts;`,
    { now, maxAttempts: MAX_ATTEMPTS, oldest: minutesFrom(now, -MAX_AGE_HOURS * 60), claimedUntil: minutesFrom(now, CLAIM_MINUTES) }
  );
  return /** @type {any} */ (row);
}

/** The mailbox behind an address: name+anything@ arrives at name@, and Gmail ignores the dots too. */
export function mailbox(/** @type {string} */ email) {
  const [name, domain] = email.toLowerCase().split("@");
  const [box] = name.split("+");
  return /^(gmail|googlemail)\.com$/.test(domain) ? `${box.replaceAll(".", "")}@gmail.com` : `${box}@${domain}`;
}

/** The codes of a mail problem. The mail server's own words can hold the visitor's address, so they are never logged. */
function reason(/** @type {unknown} */ error) {
  const { code, responseCode, name } = /** @type {{ code?: string, responseCode?: number, name?: string }} */ (error ?? {});
  return [code, responseCode].filter(Boolean).join(" ") || name || "unknown reason";
}

/**
 * Tells the visitor that the inquiry arrived, once a day for each mailbox: nobody can use our form to
 * fill someone else's.
 */
async function confirmToVisitor(/** @type {any} */ enquiry, /** @type {(email: object) => Promise<unknown>} */ send) {
  const address = mailbox(enquiry.email);
  if (!(await countUse("confirmationEmail", address)).allowed) return;
  try {
    await send({ to: enquiry.email, ...visitorEmail(enquiry) });
  } catch (error) {
    if (isRefusedAddress(error)) {
      console.error(`No confirmation for inquiry ${enquiry.reference}: the mail server refuses that address. ${reason(error)}`);
      return;
    }
    await forgetUses("confirmationEmail", address); // the next try may send it
    throw error;
  }
}

/** Sends every email that is due. Never throws, because nobody is waiting for it. */
export async function sendDueEmails() {
  const settings = mailSettings();
  if (!settings) {
    console.error("GMAIL_APP_PASSWORD holds no app password, so nobody is told about new inquiries. They are saved and wait for up to 48 hours.");
    return;
  }
  const mailer = createMailer(settings);
  const from = { name: "Vedansh Software Services", address: settings.user };
  const send = (/** @type {object} */ email) => mailer.sendMail({ from, ...email });
  const stopAt = Date.now() + TIME_BUDGET_MS;
  try {
    while (Date.now() < stopAt) {
      const enquiry = await claimNext();
      if (!enquiry) return;
      // Counted once for each inquiry: emails that fail again and again take no places from the others.
      if (enquiry.attempts === 0 && !(await countUse("notifiedEnquiries", "all")).allowed) {
        // It is saved and still due, so it waits for its turn.
        console.error("CRITICAL: too many inquiries in 24 hours, so emails about new ones wait. Someone may be flooding the form.");
        if (!(await isCounted("tooManyEmail", "all"))) {
          await send({ to: settings.notifyTo, ...tooManyEmail });
          await countUse("tooManyEmail", "all");
        }
        return;
      }
      try {
        // Each email is recorded as soon as it is out, so a later failure never repeats it.
        if (!enquiry.ownerNotifiedAt) {
          await send({ to: settings.notifyTo, replyTo: enquiry.email ?? undefined, ...ownerEmail(enquiry) });
          await query("UPDATE ContactEnquiries SET OwnerNotifiedAt = @now WHERE EnquiryId = @id;", { id: enquiry.id, now: new Date() });
        }
        if (enquiry.email && !enquiry.visitorConfirmedAt) {
          await confirmToVisitor(enquiry, send);
          await query("UPDATE ContactEnquiries SET VisitorConfirmedAt = @now WHERE EnquiryId = @id;", { id: enquiry.id, now: new Date() });
        }
        await query("UPDATE ContactEnquiries SET NextNotificationAttemptAt = NULL WHERE EnquiryId = @id;", { id: enquiry.id });
      } catch (error) {
        await recordFailure(enquiry, error);
      }
    }
  } catch (error) {
    console.error("Sending inquiry emails failed:", error instanceof Error ? error.message : String(error));
  }
}

/** Waits 1, 4, 9 and 16 minutes before the next tries, then gives up. */
async function recordFailure(/** @type {any} */ enquiry, /** @type {unknown} */ error) {
  const attempts = enquiry.attempts + 1;
  await query("UPDATE ContactEnquiries SET NotificationAttempts = @attempts, NextNotificationAttemptAt = @next WHERE EnquiryId = @id;", {
    id: enquiry.id,
    attempts,
    next: time(minutesFrom(new Date(), attempts * attempts)),
  });
  // The reference is enough to find the inquiry: never log who it is.
  console.error(
    attempts >= MAX_ATTEMPTS
      ? `CRITICAL: gave up on the emails for inquiry ${enquiry.reference} after ${attempts} attempts. Contact the visitor yourself. ${reason(error)}`
      : `Email for inquiry ${enquiry.reference} failed (attempt ${attempts}); it will be tried again. ${reason(error)}`
  );
}
