// @ts-check
/** The API: every address, who may use it, and what it does. See docs/API.md. */
import { changePassword, isSignInConfigured, publicUser, requireSession, requireUser, signIn, signOut } from "./auth.js";
import { recordContactViews } from "./contactViews.js";
import { isDatabaseConfigured, query } from "./db.js";
import {
  addNote,
  anonymise,
  dashboardSummary,
  getConfirmation,
  getEnquiry,
  pretendSaved,
  saveEnquiry,
  searchEnquiries,
  updateFollowUp,
  updateStatus,
} from "./enquiries.js";
import { exportCsv } from "./export.js";
import { HttpError, check, clientIp, json, noContent, notFound, readBody } from "./http.js";
import { runJobs } from "./jobs.js";
import { sendDueEmails } from "./outbox.js";
import { limit } from "./rateLimit.js";
import {
  changePasswordSchema,
  createUserSchema,
  enquirySchema,
  followUpSchema,
  loginSchema,
  noteSchema,
  resetPasswordSchema,
  searchSchema,
  statusSchema,
} from "./schemas.js";
import { createUser, listUsers, resetPassword, setDisabled } from "./users.js";

/**
 * @typedef {object} Context
 * @property {Request} request
 * @property {URL} url
 * @property {string} id The part of the address in brackets, for example the inquiry number.
 * @property {(work: Promise<unknown>) => void} later Continues work after the answer was sent.
 */
/** @typedef {(context: Context) => Promise<Response>} Handler */

const ID = "([0-9]{1,9})";
const USER_ID = "([0-9a-f-]{36})"; // as stored: SQL Server also finds a user by the same id in capitals

/** @type {[method: string, address: string, handler: Handler][]} */
const ROUTES = [
  // For everybody
  ["GET", "/api/health", health],
  ["GET", "/api/jobs", jobs],
  ["POST", "/api/enquiries", createEnquiry],
  ["GET", "/api/enquiries/confirmation/([A-Za-z0-9-]{1,30})", async ({ request, id }) => (await limit(request, "confirmation"), json(await getConfirmation(id)))],
  ["POST", "/api/auth/login", async ({ request }) => (await limit(request, "signIn"), json(await signIn(await readBody(request, loginSchema), clientIp(request))))],

  // For signed-in users
  ["GET", "/api/auth/me", async ({ request }) => json(publicUser(await requireSession(request)))],
  ["POST", "/api/auth/logout", async ({ request }) => (await signOut(await requireSession(request)), noContent())],
  ["POST", "/api/auth/change-password", async ({ request }) => {
    const user = await requireSession(request);
    await limit(request, "signIn");
    return json(await changePassword(user, await readBody(request, changePasswordSchema)));
  }],
  ["GET", "/api/admin/dashboard-summary", async ({ request }) => showContacts(await requireUser(request), await dashboardSummary())],
  ["GET", "/api/enquiries", async ({ request, url }) => showContacts(await requireUser(request), await searchEnquiries(check(searchSchema, filled(url))))],
  ["GET", `/api/enquiries/${ID}`, async ({ request, id }) => showContacts(await requireUser(request), await getEnquiry(Number(id)))],
  ["PATCH", `/api/enquiries/${ID}/status`, async ({ request, id }) => {
    const user = await requireUser(request);
    return showContacts(user, await updateStatus(Number(id), await readBody(request, statusSchema), user));
  }],
  ["PUT", `/api/enquiries/${ID}/follow-up`, async ({ request, id }) => {
    const user = await requireUser(request);
    return showContacts(user, await updateFollowUp(Number(id), await readBody(request, followUpSchema)));
  }],
  ["POST", `/api/enquiries/${ID}/notes`, async ({ request, id }) => {
    const user = await requireUser(request);
    return json(await addNote(Number(id), (await readBody(request, noteSchema)).note, user));
  }],

  // For administrators
  ["POST", `/api/enquiries/${ID}/anonymise`, async ({ request, id }) => {
    const admin = await requireUser(request, "Admin");
    const enquiry = await anonymise(Number(id));
    console.info(`The personal details of inquiry ${id} were removed by ${admin.id}.`);
    return showContacts(admin, enquiry);
  }],
  ["GET", "/api/admin/enquiries/export", async ({ request }) => {
    const admin = await requireUser(request, "Admin");
    console.info(`All inquiries were exported by ${admin.id}.`);
    return exportCsv(admin);
  }],
  ["GET", "/api/admin/users", async ({ request }) => (await requireUser(request, "Admin"), json(await listUsers()))],
  ["POST", "/api/admin/users", async ({ request }) => {
    const admin = await requireUser(request, "Admin");
    const user = await createUser(await readBody(request, createUserSchema));
    console.info(`User ${user.id} was created as ${user.roles[0]} by ${admin.id}.`);
    return json(user);
  }],
  ["POST", `/api/admin/users/${USER_ID}/disable`, ({ request, id }) => disable(request, id, true)],
  ["POST", `/api/admin/users/${USER_ID}/enable`, ({ request, id }) => disable(request, id, false)],
  ["POST", `/api/admin/users/${USER_ID}/reset-password`, async ({ request, id }) => {
    const admin = await requireUser(request, "Admin");
    await resetPassword(id, (await readBody(request, resetPasswordSchema)).newPassword, admin.id);
    return noContent();
  }],
];
const COMPILED = ROUTES.map(([method, address, handler]) => ({ method, pattern: new RegExp(`^${address}/?$`), handler }));

/** Answers with one or more inquiries, and records that this user has seen their contact details. */
async function showContacts(/** @type {import("./auth.js").User} */ user, /** @type {any} */ result) {
  const shown = result.items ?? result.recentEnquiries ?? [result];
  await recordContactViews(user, shown.map((/** @type {{ enquiryId: number }} */ enquiry) => enquiry.enquiryId));
  return json(result);
}

/** @type {Handler} */
async function createEnquiry({ request, later }) {
  await limit(request, "enquiry");
  await limit(request, "enquiriesPerDay");
  const enquiry = await readBody(request, enquirySchema);
  if (enquiry.websiteUrl?.trim()) return json(pretendSaved(enquiry)); // a bot; do not let it know
  const saved = await saveEnquiry(enquiry);
  later(sendDueEmails()); // the visitor never waits for the mail server
  return json(saved);
}

/** Healthy only when the database answers, so the uptime check notices a broken database too. */
async function health() {
  let healthy = false;
  try {
    await query("SELECT 1 AS ok;");
    healthy = isSignInConfigured();
  } catch (error) {
    console.error("Health check failed:", error instanceof Error ? error.message : String(error));
  }
  return json({ status: healthy ? "healthy" : "unhealthy", timestampUtc: new Date() }, healthy ? 200 : 503);
}

/** @type {Handler} */
async function jobs({ request }) {
  await limit(request, "jobs");
  await runJobs();
  return json({ ok: true });
}

async function disable(/** @type {Request} */ request, /** @type {string} */ id, /** @type {boolean} */ disabled) {
  const admin = await requireUser(request, "Admin");
  await setDisabled(id, disabled, admin.id);
  return noContent();
}

/** The search fields of the address that hold something. */
const filled = (/** @type {URL} */ url) => Object.fromEntries([...url.searchParams].filter(([, value]) => value !== ""));

/**
 * Answers one request. Never throws.
 * @param {Request} request
 * @param {{ later: (work: Promise<unknown>) => void }} tools
 */
export async function handle(request, { later }) {
  try {
    const url = new URL(request.url, "http://localhost");
    const matching = COMPILED.filter((route) => route.pattern.test(url.pathname));
    if (!matching.length) throw notFound();
    const route = matching.find(({ method }) => method === request.method);
    if (!route) throw new HttpError(405, { message: "Method not allowed." }, { Allow: matching.map(({ method }) => method).join(", ") });
    if (!isDatabaseConfigured()) {
      // Nothing is set up yet, so there is no work to do and nothing to report as broken.
      if (url.pathname === "/api/jobs") return json({ ok: true, database: "not configured" });
      throw new HttpError(503, { message: "The inquiry database is not set up yet." });
    }
    return await route.handler({ request, url, id: route.pattern.exec(url.pathname)?.[1] ?? "", later });
  } catch (error) {
    if (error instanceof HttpError) return json(error.body, error.status, error.headers);
    console.error(`${request.method} request failed:`, error instanceof Error ? error.stack : String(error));
    return json({ message: "Something went wrong. Please try again." }, 500);
  }
}
