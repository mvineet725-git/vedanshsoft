// @ts-check
/**
 * SQL Server access. Setting: SQLSERVER_CONNECTION, for example
 *   Server=db.example.com,1433;Database=vsite;User Id=vsite_app;Password=...;Encrypt=true
 * Every value is sent as a parameter, never as part of the SQL text.
 */
import sql from "mssql";

/** @typedef {Record<string, unknown>} Params */
/** @typedef {Record<string, any>} Row */

/** @type {Promise<sql.ConnectionPool> | undefined} */
let pool;

export const isDatabaseConfigured = () => Boolean(process.env.SQLSERVER_CONNECTION);

/** @param {Partial<sql.config>} options */
async function connect(options) {
  const connection = process.env.SQLSERVER_CONNECTION;
  if (!connection) throw new Error("SQLSERVER_CONNECTION is not set.");
  const settings = sql.ConnectionPool.parseConnectionString(connection);
  return new sql.ConnectionPool({ ...settings, connectionTimeout: 10_000, ...options }).connect();
}

/** The connections shared by all requests of this function instance. */
function connections() {
  // Vercel can run many copies of this function; each one keeps only a few connections.
  pool ??= connect({ requestTimeout: 15_000, pool: { min: 0, max: 5, idleTimeoutMillis: 30_000 } }).catch((error) => {
    pool = undefined; // the next request tries again
    throw error;
  });
  return pool;
}

export async function closeDatabase() {
  const open = pool;
  pool = undefined;
  await (await open)?.close();
}

/** Marks a whole number (or null), so SQL Server never has to guess the type of an empty value. */
export const int = (/** @type {number | null | undefined} */ value) => ({ type: sql.Int, value: value ?? null });
/** A date and time (or null). */
export const time = (/** @type {Date | null | undefined} */ value) => ({ type: sql.DateTime2(7), value: value ?? null });

/** @param {unknown} value */
function typed(value) {
  if (value instanceof Date) return time(value);
  if (typeof value === "number") return int(value);
  if (typeof value === "boolean") return { type: sql.Bit, value };
  if (typeof value === "string" || value === null || value === undefined) {
    const text = value ?? null;
    return { type: text && text.length > 4000 ? sql.NVarChar(sql.MAX) : sql.NVarChar(4000), value: text };
  }
  return /** @type {{ type: any, value: unknown }} */ (value);
}

/**
 * Runs SQL and returns one list of rows for each SELECT in it.
 * @param {string} text
 * @param {Params} [params]
 * @returns {Promise<Row[][]>}
 */
export async function queryAll(text, params = {}) {
  const request = (await connections()).request();
  for (const [name, value] of Object.entries(params)) {
    const parameter = typed(value);
    request.input(name, parameter.type, parameter.value);
  }
  const result = await request.query(text);
  return /** @type {Row[][]} */ (/** @type {unknown} */ (result.recordsets));
}

/** Runs SQL and returns the rows of its first SELECT. */
export async function query(/** @type {string} */ text, /** @type {Params} */ params = {}) {
  return (await queryAll(text, params))[0] ?? [];
}

/**
 * Runs the parts of a database script one after the other on one connection, so a transaction can
 * span several parts. Used only by migrate.js.
 * @param {string[]} parts
 */
export async function runScript(parts) {
  const single = await connect({ requestTimeout: 300_000, pool: { min: 1, max: 1 } });
  try {
    for (const part of parts) await single.request().batch(part);
  } finally {
    await single.close(); // undoes a transaction that a failed part left open
  }
}

/** True when SQL Server refused a row because a unique value was already there. */
export function isDuplicate(/** @type {unknown} */ error) {
  const number = /** @type {{ number?: number }} */ (error ?? {}).number;
  return number === 2601 || number === 2627;
}
