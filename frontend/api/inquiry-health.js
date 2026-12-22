// @ts-check
/**
 * GET /api/inquiry-health (Vercel Function)
 *
 * Signs in to the mail server, without sending anything, to prove that inquiry emails can go
 * out. The Uptime workflow calls it every 15 minutes, so an expired or revoked Gmail App
 * Password raises an alert instead of quietly losing inquiries.
 *
 * Answers only yes or no. The result is reused for a while, so calling this address
 * repeatedly cannot flood the mail server with sign-ins.
 */
import { createMailer, mailSettings } from "../server/mail.js";

const REUSE_OK_MS = 10 * 60 * 1000;
const REUSE_FAILED_MS = 60 * 1000;

/** @type {{ ok: boolean, until: number } | null} */
let last = null;

function answer(/** @type {boolean} */ ok) {
  return new Response(JSON.stringify({ ok }), {
    status: ok ? 200 : 503,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/** @type {Promise<boolean> | null} The check that runs now. Everybody who asks meanwhile gets its result. */
let running = null;

async function check() {
  const settings = mailSettings();
  let ok = false;
  if (settings) {
    try {
      await createMailer(settings).verify();
      ok = true;
    } catch (error) {
      console.error("Inquiry email check failed:", error instanceof Error ? error.message : String(error));
    }
  }
  last = { ok, until: Date.now() + (ok ? REUSE_OK_MS : REUSE_FAILED_MS) };
  return ok;
}

export async function GET() {
  if (last && Date.now() < last.until) return answer(last.ok);
  running ??= check().finally(() => {
    running = null;
  });
  return answer(await running);
}
