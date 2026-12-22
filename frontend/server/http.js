// @ts-check
const MAX_BODY_CHARS = 16_000;

/** An answer other than success. `body` is sent as JSON; the admin screens show its message or errors. */
export class HttpError extends Error {
  /** @param {number} status @param {Record<string, unknown>} body @param {Record<string, string>} [headers] */
  constructor(status, body, headers = {}) {
    super(String(body.message ?? body.title ?? status));
    this.status = status;
    this.body = body;
    this.headers = headers;
  }
}

export const notFound = () => new HttpError(404, { message: "Not found." });
export const badRequest = (/** @type {string} */ message) => new HttpError(400, { message });
/** @param {Record<string, string[]>} errors The messages for each field. */
export const invalid = (errors) => new HttpError(400, { title: "Please correct the errors below.", errors });

/** @param {unknown} body @param {number} [status] @param {Record<string, string>} [headers] */
export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

export const noContent = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/** The visitor's address as Vercel reports it; a visitor cannot fake these headers there. */
export function clientIp(/** @type {Request} */ request) {
  return request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/** The content type without its options, for example "application/json". */
export const mediaType = (/** @type {Request} */ request) =>
  (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();

/**
 * Reads the JSON body and checks it.
 * @template {import("zod").ZodType} T
 * @param {Request} request
 * @param {T} schema
 * @returns {Promise<import("zod").output<T>>}
 */
export async function readBody(request, schema) {
  // Another website cannot send exactly this type without permission, so it cannot use a visitor's browser.
  if (mediaType(request) !== "application/json") {
    throw new HttpError(415, { message: "Send the request as JSON." });
  }
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) throw new HttpError(413, { message: "The request is too large." });
  /** @type {unknown} */
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    throw badRequest("The request is not valid JSON.");
  }
  return check(schema, body);
}

/**
 * @template {import("zod").ZodType} T
 * @param {T} schema
 * @param {unknown} value
 * @returns {import("zod").output<T>}
 */
export function check(schema, value) {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  /** @type {Record<string, string[]>} */
  const errors = {};
  for (const issue of parsed.error.issues) (errors[String(issue.path[0] ?? "request")] ??= []).push(issue.message);
  throw invalid(errors);
}
