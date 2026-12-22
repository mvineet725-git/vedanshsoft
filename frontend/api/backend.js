// @ts-check
/**
 * The API for saved inquiries and the admin area (Vercel Function). vercel.json sends every address
 * of the API here; server/router.js decides what to do. One function for all of them keeps one set
 * of database connections and stays within the number of functions a Vercel plan allows.
 *
 * Settings: SQLSERVER_CONNECTION, JWT_SECRET, RETENTION_MONTHS (see PRODUCTION_ENVIRONMENT_VARIABLES.md)
 * and the mail settings of inquiry.js.
 */
import { waitUntil } from "@vercel/functions";
import { handle } from "../server/router.js";

const answer = (/** @type {Request} */ request) => handle(request, { later: waitUntil });

export { answer as GET, answer as POST, answer as PUT, answer as PATCH, answer as DELETE };
