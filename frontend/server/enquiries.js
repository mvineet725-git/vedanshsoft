// @ts-check
import { randomInt } from "node:crypto";
import { int, isDuplicate, query, queryAll, time } from "./db.js";
import { PRODUCTS, SOURCES, STATUSES, STATUS_CLOSED, STATUS_CONVERTED, STATUS_NEW } from "./enums.js";
import { HttpError, notFound } from "./http.js";

/** @typedef {import("zod").output<typeof import("./schemas.js").enquirySchema>} NewEnquiry */
/** @typedef {import("zod").output<typeof import("./schemas.js").searchSchema>} Search */

const LIST_COLUMNS = `EnquiryId AS enquiryId, EnquiryReferenceNumber AS enquiryReferenceNumber, FullName AS fullName,
  MobileNumber AS mobileNumber, Email AS email, OrganizationName AS organizationName, City AS city,
  ProductInterestedIn AS productInterestedIn, EnquirySource AS enquirySource, Status AS status,
  NextFollowUpDate AS nextFollowUpDate, CreatedAt AS createdAt`;

const REFERENCE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // without I, O, 0 and 1, which look alike

/** For example VSS-20261015-X7K2PQR4T. The random part is long enough that nobody can guess one. */
export function newReference(now = new Date()) {
  const random = Array.from({ length: 9 }, () => REFERENCE_LETTERS[randomInt(REFERENCE_LETTERS.length)]).join("");
  return `VSS-${now.toISOString().slice(0, 10).replaceAll("-", "")}-${random}`;
}

/** @param {{ enquiryReferenceNumber: string, createdAt: Date, productInterestedIn: number }} saved */
function confirmation(saved, /** @type {string | null} */ fullName) {
  return {
    enquiryReferenceNumber: saved.enquiryReferenceNumber,
    submittedAt: saved.createdAt,
    // The name just typed, never the stored one: a reference or mobile number must not reveal who it is.
    fullName,
    productInterestedIn: saved.productInterestedIn,
  };
}

/**
 * Saves an inquiry once. The website sends a submission key for each filled-in form; without one,
 * the same mobile number and product within 2 minutes count as a repeat.
 * @param {NewEnquiry} enquiry
 */
export async function saveEnquiry(enquiry) {
  const now = new Date();
  const repeated = await findRepeat(enquiry, now);
  if (repeated) return confirmation(repeated, enquiry.fullName);

  const reference = newReference(now);
  try {
    await query(
      `INSERT INTO ContactEnquiries (EnquiryReferenceNumber, FullName, MobileNumber, Email, OrganizationName, OrganizationType, City,
         ProductInterestedIn, PreferredContactMethod, Message, ConsentAccepted, ConsentAcceptedAt, PrivacyPolicyVersion, SubmissionKey,
         EnquirySource, UtmSource, UtmMedium, UtmCampaign, Status, CreatedAt, UpdatedAt, Version, NotificationAttempts)
       VALUES (@reference, @fullName, @mobileNumber, @email, @organizationName, @organizationType, @city,
         @product, @contactMethod, @message, 1, @now, @policy, @submissionKey,
         @source, @utmSource, @utmMedium, @utmCampaign, @status, @now, @now, 0, 0);`,
      {
        reference,
        now,
        fullName: enquiry.fullName,
        mobileNumber: enquiry.mobileNumber,
        email: enquiry.email,
        organizationName: enquiry.organizationName,
        organizationType: enquiry.organizationType,
        city: enquiry.city,
        product: enquiry.productInterestedIn,
        contactMethod: int(enquiry.preferredContactMethod),
        message: enquiry.message,
        policy: enquiry.privacyPolicyVersion,
        submissionKey: enquiry.submissionKey ?? null,
        source: enquiry.enquirySource,
        utmSource: enquiry.utmSource,
        utmMedium: enquiry.utmMedium,
        utmCampaign: enquiry.utmCampaign,
        status: STATUS_NEW,
      }
    );
  } catch (error) {
    // The same form arrived twice at the same moment and the other one was saved first.
    const first = isDuplicate(error) && enquiry.submissionKey ? await findRepeat(enquiry, now) : undefined;
    if (!first) throw error;
    return confirmation(first, enquiry.fullName);
  }
  return confirmation({ enquiryReferenceNumber: reference, createdAt: now, productInterestedIn: enquiry.productInterestedIn }, enquiry.fullName);
}

/** @param {NewEnquiry} enquiry @param {Date} now @returns {Promise<any>} */
async function findRepeat(enquiry, now) {
  const columns = "TOP (1) EnquiryReferenceNumber AS enquiryReferenceNumber, CreatedAt AS createdAt, ProductInterestedIn AS productInterestedIn";
  const rows = enquiry.submissionKey
    ? await query(`SELECT ${columns} FROM ContactEnquiries WHERE SubmissionKey = CAST(@key AS uniqueidentifier);`, { key: enquiry.submissionKey })
    : await query(
        `SELECT ${columns} FROM ContactEnquiries
         WHERE MobileNumber = @mobile AND ProductInterestedIn = @product AND CreatedAt >= @since ORDER BY CreatedAt DESC;`,
        { mobile: enquiry.mobileNumber, product: enquiry.productInterestedIn, since: new Date(now.getTime() - 2 * 60_000) }
      );
  return rows[0];
}

/** What a bot sees after filling in the hidden field: it looks saved, but nothing is. */
export function pretendSaved(/** @type {NewEnquiry} */ enquiry) {
  const now = new Date();
  return confirmation({ enquiryReferenceNumber: newReference(now), createdAt: now, productInterestedIn: enquiry.productInterestedIn }, enquiry.fullName);
}

export async function getConfirmation(/** @type {string} */ reference) {
  const [row] = await query(
    `SELECT EnquiryReferenceNumber AS enquiryReferenceNumber, CreatedAt AS createdAt, ProductInterestedIn AS productInterestedIn
     FROM ContactEnquiries WHERE EnquiryReferenceNumber = @reference;`,
    { reference }
  );
  if (!row) throw notFound();
  return confirmation(/** @type {any} */ (row), null);
}

/**
 * One page of the matching inquiries. A page after the last one gives the last one: a number of
 * matches without the inquiries themselves would not be counted as contacts seen.
 * @param {Search} search
 * @returns {Promise<{ items: import("./db.js").Row[], totalCount: number, page: number, pageSize: number, totalPages: number }>}
 */
export async function searchEnquiries(search) {
  // Only fixed pieces of SQL are joined here; everything typed by the user is a parameter.
  const where = [
    search.search &&
      `(CHARINDEX(@search, FullName) > 0 OR CHARINDEX(@search, MobileNumber) > 0
        OR CHARINDEX(@search, OrganizationName) > 0 OR CHARINDEX(@search, EnquiryReferenceNumber) > 0)`,
    search.city && "CHARINDEX(@city, City) > 0",
    search.product !== undefined && "ProductInterestedIn = @product",
    search.status !== undefined && "Status = @status",
    search.source !== undefined && "EnquirySource = @source",
    search.fromDate && "CreatedAt >= @fromDate",
    search.toDate && "CreatedAt <= @toDate",
  ].filter(Boolean);
  const filter = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { page, pageSize } = search;
  const [[{ totalCount }], items] = await queryAll(
    `SELECT COUNT(*) AS totalCount FROM ContactEnquiries ${filter};
     SELECT ${LIST_COLUMNS} FROM ContactEnquiries ${filter}
     ORDER BY CreatedAt DESC, EnquiryId DESC OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY;`,
    {
      search: search.search ?? null,
      city: search.city ?? null,
      product: int(search.product),
      status: int(search.status),
      source: int(search.source),
      fromDate: time(search.fromDate),
      toDate: time(search.toDate),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }
  );
  const totalPages = Math.ceil(totalCount / pageSize);
  if (page > Math.max(totalPages, 1)) return searchEnquiries({ ...search, page: Math.max(totalPages, 1) });
  return { items, totalCount, page, pageSize, totalPages };
}

export async function getEnquiry(/** @type {number} */ id) {
  const [[enquiry], notes, statusHistory] = await queryAll(
    `SELECT ${LIST_COLUMNS}, OrganizationType AS organizationType, PreferredContactMethod AS preferredContactMethod, Message AS message,
       AssignedTo AS assignedTo, ClosedReason AS closedReason, UtmSource AS utmSource, UtmMedium AS utmMedium, UtmCampaign AS utmCampaign,
       UpdatedAt AS updatedAt, AnonymisedAt AS anonymisedAt, Version AS version
     FROM ContactEnquiries WHERE EnquiryId = @id;
     SELECT EnquiryNoteId AS enquiryNoteId, Note AS note, CreatedBy AS createdBy, CreatedAt AS createdAt
     FROM EnquiryNotes WHERE EnquiryId = @id ORDER BY CreatedAt DESC, EnquiryNoteId DESC;
     SELECT FromStatus AS fromStatus, ToStatus AS toStatus, ClosedReason AS closedReason, ChangedBy AS changedBy, ChangedAt AS changedAt
     FROM EnquiryStatusHistory WHERE EnquiryId = @id ORDER BY ChangedAt DESC, EnquiryStatusHistoryId DESC;`,
    { id }
  );
  if (!enquiry) throw notFound();
  return { ...enquiry, notes, statusHistory };
}

/** Explains why a change touched no row: the inquiry is gone, or someone else changed it first. */
async function refuseChange(/** @type {number} */ id) {
  const [found] = await query("SELECT EnquiryId FROM ContactEnquiries WHERE EnquiryId = @id;", { id });
  if (!found) throw notFound();
  throw new HttpError(409, { message: "This inquiry was changed by someone else. Reload the page and try again." });
}

/**
 * @param {number} id
 * @param {{ status: number, closedReason?: number | null, version?: number | null }} change
 * @param {{ id: string, email: string }} user who made the change
 */
export async function updateStatus(id, change, user) {
  const [[{ changed }]] = await queryAll(
    `SET XACT_ABORT ON;
     DECLARE @before TABLE (Status int NOT NULL, ClosedReason int NULL);
     BEGIN TRANSACTION;
     UPDATE ContactEnquiries
     SET Status = @status, ClosedReason = @closedReason, UpdatedAt = @now, Version = Version + 1
     OUTPUT deleted.Status, deleted.ClosedReason INTO @before
     WHERE EnquiryId = @id AND (@version IS NULL OR Version = @version);
     INSERT INTO EnquiryStatusHistory (EnquiryId, FromStatus, ToStatus, ClosedReason, ChangedBy, ChangedByUserId, ChangedAt)
     SELECT @id, Status, @status, @closedReason, @email, @userId, @now FROM @before
     WHERE Status <> @status OR ISNULL(ClosedReason, -1) <> ISNULL(@closedReason, -1);
     COMMIT TRANSACTION;
     SELECT COUNT(*) AS changed FROM @before;`,
    {
      id,
      status: change.status,
      closedReason: int(change.status === STATUS_CLOSED ? change.closedReason : null), // only a closed lead has one
      version: int(change.version),
      email: user.email,
      userId: user.id,
      now: new Date(),
    }
  );
  if (!changed) await refuseChange(id);
  return getEnquiry(id);
}

/** @param {number} id @param {{ nextFollowUpDate: string | null, version?: number | null }} change */
export async function updateFollowUp(id, change) {
  const [row] = await query(
    `UPDATE ContactEnquiries SET NextFollowUpDate = @date, UpdatedAt = @now, Version = Version + 1
     OUTPUT inserted.EnquiryId WHERE EnquiryId = @id AND (@version IS NULL OR Version = @version);`,
    {
      id,
      date: time(change.nextFollowUpDate ? new Date(`${change.nextFollowUpDate}T00:00:00Z`) : null),
      version: int(change.version),
      now: new Date(),
    }
  );
  if (!row) await refuseChange(id);
  return getEnquiry(id);
}

/** @param {number} id @param {string} note @param {{ id: string, email: string }} user who wrote it */
export async function addNote(id, note, user) {
  // No notes after the details were removed: they could name the person again.
  const [saved] = await query(
    `SET XACT_ABORT ON;
     BEGIN TRANSACTION;
     UPDATE ContactEnquiries SET UpdatedAt = @now WHERE EnquiryId = @id AND AnonymisedAt IS NULL;
     IF @@ROWCOUNT = 1
       INSERT INTO EnquiryNotes (EnquiryId, Note, CreatedBy, CreatedByUserId, CreatedAt)
       OUTPUT inserted.EnquiryNoteId AS enquiryNoteId, inserted.Note AS note, inserted.CreatedBy AS createdBy, inserted.CreatedAt AS createdAt
       VALUES (@id, @note, @email, @userId, @now);
     COMMIT TRANSACTION;`,
    { id, note, email: user.email, userId: user.id, now: new Date() }
  );
  if (!saved) throw notFound();
  return saved;
}

// Permanently removes everything that identifies the person, notes included. The rest of the row
// stays for the statistics. Used for one inquiry on request and for old ones by the daily job.
const removeDetails = (/** @type {string} */ which) => `
  SET XACT_ABORT ON;
  DECLARE @removed TABLE (EnquiryId int PRIMARY KEY);
  BEGIN TRANSACTION;
  UPDATE TOP (500) ContactEnquiries
  SET FullName = N'Details removed', MobileNumber = N'', Email = NULL, OrganizationName = NULL, City = NULL, Message = NULL,
      SubmissionKey = NULL, NextFollowUpDate = NULL, AnonymisedAt = @now, UpdatedAt = @now, Version = Version + 1
  OUTPUT inserted.EnquiryId INTO @removed
  WHERE AnonymisedAt IS NULL AND ${which};
  DELETE FROM EnquiryNotes WHERE EnquiryId IN (SELECT EnquiryId FROM @removed);
  COMMIT TRANSACTION;
  SELECT COUNT(*) AS removed FROM @removed;`;

export async function anonymise(/** @type {number} */ id) {
  await query(removeDetails("EnquiryId = @id"), { id, now: new Date() });
  return getEnquiry(id);
}

/** Removes the details of inquiries that are closed and unchanged since the given moment. */
export async function anonymiseClosedBefore(/** @type {Date} */ cutoff) {
  const [{ removed }] = await query(removeDetails("Status = @closed AND UpdatedAt < @cutoff"), {
    closed: STATUS_CLOSED,
    cutoff,
    now: new Date(),
  });
  return /** @type {number} */ (removed);
}

/** Midnight at the start of today in India, written as UTC: how follow-up dates are stored. */
export function todayInIndia(now = new Date()) {
  return new Date(`${new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10)}T00:00:00Z`);
}

export async function dashboardSummary() {
  const count = (/** @type {string} */ column) => `SELECT ${column} AS value, COUNT(*) AS total FROM ContactEnquiries GROUP BY ${column};`;
  // Same rule for follow-ups as src/lib/followUp.ts: India's date, open leads only.
  const [[totals], products, statuses, sources, recentEnquiries] = await queryAll(
    `SELECT COUNT(*) AS totalEnquiries,
       COUNT(CASE WHEN Status = @new THEN 1 END) AS newEnquiries,
       COUNT(CASE WHEN Status NOT IN (@converted, @closed) AND NextFollowUpDate = @today THEN 1 END) AS followUpsDueToday,
       COUNT(CASE WHEN Status NOT IN (@converted, @closed) AND NextFollowUpDate < @today THEN 1 END) AS overdueFollowUps
     FROM ContactEnquiries;
     ${count("ProductInterestedIn")} ${count("Status")} ${count("EnquirySource")}
     SELECT TOP (10) ${LIST_COLUMNS} FROM ContactEnquiries ORDER BY CreatedAt DESC, EnquiryId DESC;`,
    { new: STATUS_NEW, converted: STATUS_CONVERTED, closed: STATUS_CLOSED, today: todayInIndia() }
  );
  const byName = (/** @type {import("./db.js").Row[]} */ rows, /** @type {string[]} */ names) =>
    Object.fromEntries(rows.map((row) => [names[row.value] ?? String(row.value), row.total]));
  return {
    ...totals,
    enquiriesByProduct: byName(products, PRODUCTS.map((product) => product.key)),
    enquiriesByStatus: byName(statuses, STATUSES),
    enquiriesBySource: byName(sources, SOURCES),
    recentEnquiries,
  };
}
