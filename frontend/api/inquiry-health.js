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

export async function GET() {
  const now = Date.now();
  if (last && now < last.until) return answer(last.ok);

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
  last = { ok, until: now + (ok ? REUSE_OK_MS : REUSE_FAILED_MS) };
  return answer(ok);
}
