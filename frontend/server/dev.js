// @ts-check
/**
 * Runs the functions in api/ on this computer: npm run dev:api (settings from .env.local).
 * "npm run dev" sends /api requests here. Vercel does not use this file.
 */
import { createServer } from "node:http";
import * as backend from "../api/backend.js";
import * as inquiry from "../api/inquiry.js";
import * as inquiryHealth from "../api/inquiry-health.js";

const PORT = Number(process.env.API_PORT || 5280);
/** @type {Record<string, Record<string, unknown>>} */
const FUNCTIONS = { "/api/inquiry": inquiry, "/api/inquiry-health": inquiryHealth };

createServer(async (incoming, outgoing) => {
  const url = new URL(incoming.url ?? "/", `http://${incoming.headers.host ?? "localhost"}`);
  const functions = FUNCTIONS[url.pathname] ?? /** @type {Record<string, unknown>} */ (backend);
  const handler = /** @type {((request: Request) => Promise<Response>) | undefined} */ (functions[incoming.method ?? "GET"]);
  /** @type {Buffer[]} */
  const chunks = [];
  for await (const chunk of incoming) chunks.push(chunk);
  const response = handler
    ? await handler(
        new Request(url, {
          method: incoming.method,
          headers: /** @type {Record<string, string>} */ (incoming.headers),
          body: chunks.length && !["GET", "HEAD"].includes(incoming.method ?? "GET") ? Buffer.concat(chunks) : undefined,
        })
      )
    : new Response(null, { status: 405 });
  outgoing.writeHead(response.status, Object.fromEntries(response.headers));
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}).listen(PORT, "127.0.0.1", () => console.info(`API: http://localhost:${PORT}/api/health`));
