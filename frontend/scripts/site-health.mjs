#!/usr/bin/env node
/**
 * Site health check for the live website (roadmap: performance and health model).
 *
 * Checks, in order:
 *   1. Every page in sitemap.xml: HTTP 200, a title, one meta description and a canonical
 *      link that points at the page itself; slow responses are reported.
 *   2. Redirects: http and the bare domain end on the https www address.
 *   3. Security headers on the home page.
 *   4. The TLS certificate: fails under 14 days left, warns under 30.
 *   5. robots.txt names the sitemap; the inquiry function answers GET with 405; a missing file or
 *      API address gives 404.
 *   6. Lighthouse (mobile) on the key pages against the score and Core Web Vitals budgets
 *      below. Skip with --skip-lighthouse.
 *
 * Exit code 1 when any check fails, so the scheduled GitHub workflow fails and GitHub
 * emails the owner. A Markdown summary is written to $GITHUB_STEP_SUMMARY when set.
 *
 * Usage (from frontend/):  node scripts/site-health.mjs [--skip-lighthouse] [--report-dir <dir>]
 * The site address comes from SITE_URL in src/lib/constants.ts (override: SITE_URL env).
 */
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import tls from "node:tls";
import { fileURLToPath } from "node:url";

// ---- Budgets -------------------------------------------------------------------------
// Live baseline (18 Dec 2026, Lighthouse mobile): performance 98-99, accessibility 98-99,
// best practices 96, SEO 100, LCP 0.9-1.9 s, CLS 0. The budgets leave room for run-to-run
// noise on shared CI machines; a drop below them is a real regression worth a look.
const LIGHTHOUSE_VERSION = "13.9.0";
const LIGHTHOUSE_PAGES = ["/", "/societysphere", "/educationsphere", "/pricing", "/contact"];
const MIN_SCORES = { performance: 85, accessibility: 95, "best-practices": 90, seo: 95 };
const MAX_LCP_MS = 2500; // Google's "good" Largest Contentful Paint
const MAX_CLS = 0.1; // Google's "good" Cumulative Layout Shift
const SLOW_RESPONSE_MS = 2000;
const CERT_FAIL_DAYS = 14;
const CERT_WARN_DAYS = 30;
const REQUIRED_HEADERS = [
  "content-security-policy",
  "strict-transport-security",
  "x-content-type-options",
  "x-frame-options",
  "referrer-policy",
  "permissions-policy",
];

// ---- Setup ---------------------------------------------------------------------------
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const skipLighthouse = args.includes("--skip-lighthouse");
const reportDirArg = args.indexOf("--report-dir");
const reportDir = resolve(reportDirArg >= 0 ? args[reportDirArg + 1] : join(here, "..", "site-health-report"));

function siteUrlFromConstants() {
  const source = readFileSync(join(here, "..", "src", "lib", "constants.ts"), "utf8");
  const match = source.match(/export const SITE_URL = "([^"]+)"/);
  if (!match) throw new Error("SITE_URL not found in src/lib/constants.ts");
  return match[1];
}
const SITE = (process.env.SITE_URL || siteUrlFromConstants()).replace(/\/$/, "");
const HOST = new URL(SITE).hostname;
const BARE_HOST = HOST.replace(/^www\./, "");

const results = []; // { area, check, status: "pass" | "warn" | "fail", detail }
const record = (area, check, status, detail = "") => {
  results.push({ area, check, status, detail });
  const mark = { pass: "OK  ", warn: "WARN", fail: "FAIL" }[status];
  console.log(`${mark} [${area}] ${check}${detail ? ` - ${detail}` : ""}`);
};

async function get(url, options = {}) {
  const started = performance.now();
  const response = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(30000), ...options });
  const body = await response.text();
  return { response, body, ms: Math.round(performance.now() - started) };
}

// ---- 1. Pages from the sitemap -------------------------------------------------------
async function checkPages() {
  const { response, body } = await get(`${SITE}/sitemap.xml`);
  if (response.status !== 200) return record("pages", "sitemap.xml", "fail", `HTTP ${response.status}`);
  const urls = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  record("pages", "sitemap.xml", urls.length ? "pass" : "fail", `${urls.length} pages listed`);

  for (const url of urls) {
    try {
      const page = await get(url);
      const html = page.body;
      const problems = [];
      if (page.response.status !== 200) problems.push(`HTTP ${page.response.status}`);
      const title = html.match(/<title[^>]*>([^<]*)<\/title>/)?.[1]?.trim();
      if (!title) problems.push("no title");
      const descriptions = html.match(/<meta[^>]*name="description"[^>]*>/g) ?? [];
      if (descriptions.length !== 1) problems.push(`${descriptions.length} meta descriptions`);
      const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
      if (canonical !== url) problems.push(`canonical is ${canonical ?? "missing"}`);
      if (problems.length) record("pages", url, "fail", problems.join("; "));
      else if (page.ms > SLOW_RESPONSE_MS) record("pages", url, "warn", `slow response: ${page.ms} ms`);
      else record("pages", url, "pass", `${page.ms} ms`);
    } catch (error) {
      record("pages", url, "fail", error.message);
    }
  }
}

// ---- 2. Redirects --------------------------------------------------------------------
async function checkRedirects() {
  for (const from of [`http://${BARE_HOST}/`, `https://${BARE_HOST}/`, `http://${HOST}/`]) {
    try {
      const { response } = await get(from);
      const ok = response.url === `${SITE}/` && response.status === 200;
      record("redirects", from, ok ? "pass" : "fail", ok ? `-> ${response.url}` : `ended at ${response.url} (HTTP ${response.status})`);
    } catch (error) {
      record("redirects", from, "fail", error.message);
    }
  }
}

// ---- 3. Security headers -------------------------------------------------------------
async function checkHeaders() {
  const { response } = await get(`${SITE}/`);
  for (const header of REQUIRED_HEADERS) {
    const value = response.headers.get(header);
    record("security", `header ${header}`, value ? "pass" : "fail", value ? "" : "missing");
  }
}

// ---- 4. TLS certificate --------------------------------------------------------------
function certificateExpiry() {
  return new Promise((resolvePromise, reject) => {
    const socket = tls.connect({ host: HOST, port: 443, servername: HOST, timeout: 15000 }, () => {
      const cert = socket.getPeerCertificate();
      socket.end();
      resolvePromise(new Date(cert.valid_to));
    });
    socket.on("error", reject);
    socket.on("timeout", () => socket.destroy(new Error("TLS connection timed out")));
  });
}

async function checkCertificate() {
  try {
    const expires = await certificateExpiry();
    const days = Math.floor((expires.getTime() - Date.now()) / 86400000);
    const status = days < CERT_FAIL_DAYS ? "fail" : days < CERT_WARN_DAYS ? "warn" : "pass";
    record("security", "TLS certificate", status, `${days} days left (expires ${expires.toISOString().slice(0, 10)})`);
  } catch (error) {
    record("security", "TLS certificate", "fail", error.message);
  }
}

// ---- 5. robots.txt and the inquiry function ------------------------------------------
async function checkMisc() {
  const robots = await get(`${SITE}/robots.txt`);
  const hasSitemap = robots.response.status === 200 && robots.body.includes(`Sitemap: ${SITE}/sitemap.xml`);
  record("pages", "robots.txt names the sitemap", hasSitemap ? "pass" : "fail");

  const inquiry = await get(`${SITE}/api/inquiry`);
  const ok = inquiry.response.status === 405 && inquiry.body.includes("method_not_allowed");
  record("functions", "inquiry function answers", ok ? "pass" : "fail", `HTTP ${inquiry.response.status}`);

  for (const path of ["/assets/no-such-file.js", "/api/no-such-address", "/.env"]) {
    const { response } = await get(`${SITE}${path}`);
    record("pages", `${path} is not found`, response.status === 404 ? "pass" : "fail", `HTTP ${response.status}`);
  }
}

// ---- 6. Lighthouse -------------------------------------------------------------------
const lighthouseRows = [];

function runLighthouse(path) {
  const name = path === "/" ? "home" : path.replace(/^\//, "").replace(/\//g, "-");
  const outBase = join(reportDir, name);
  const lighthouseArgs = [
    "-y",
    `lighthouse@${LIGHTHOUSE_VERSION}`,
    `${SITE}${path}`,
    "--quiet",
    "--only-categories=performance,accessibility,best-practices,seo",
    "--output=json",
    "--output=html",
    `--output-path=${outBase}`,
    "--chrome-flags=--headless=new --no-sandbox",
  ];
  const windows = process.platform === "win32";
  const run = spawnSync("npx", windows ? lighthouseArgs.map((a) => (a.includes(" ") ? `"${a}"` : a)) : lighthouseArgs, {
    shell: windows,
    encoding: "utf8",
    timeout: 180000,
  });
  const jsonPath = `${outBase}.report.json`;
  if (run.status !== 0 || !existsSync(jsonPath)) {
    throw new Error(`lighthouse exited ${run.status}: ${(run.stderr || "").trim().split("\n").slice(-2).join(" ")}`);
  }
  const report = JSON.parse(readFileSync(jsonPath, "utf8"));
  const scores = Object.fromEntries(Object.entries(report.categories).map(([key, c]) => [key, Math.round(c.score * 100)]));
  return {
    scores,
    lcp: report.audits["largest-contentful-paint"].numericValue,
    cls: report.audits["cumulative-layout-shift"].numericValue,
    tbt: report.audits["total-blocking-time"].numericValue,
  };
}

function lighthouseProblems(result) {
  const problems = Object.entries(MIN_SCORES)
    .filter(([key, min]) => (result.scores[key] ?? 0) < min)
    .map(([key, min]) => `${key} ${result.scores[key]} < ${min}`);
  if (result.lcp > MAX_LCP_MS) problems.push(`LCP ${(result.lcp / 1000).toFixed(1)} s > ${MAX_LCP_MS / 1000} s`);
  if (result.cls > MAX_CLS) problems.push(`CLS ${result.cls.toFixed(3)} > ${MAX_CLS}`);
  return problems;
}

async function checkLighthouse() {
  mkdirSync(reportDir, { recursive: true });
  for (const path of LIGHTHOUSE_PAGES) {
    try {
      let result = runLighthouse(path);
      // One retry: a single slow run on a shared machine is not a regression.
      if (lighthouseProblems(result).length) result = runLighthouse(path);
      const problems = lighthouseProblems(result);
      lighthouseRows.push({ path, ...result });
      const s = result.scores;
      const summary = `perf ${s.performance}, a11y ${s.accessibility}, best ${s["best-practices"]}, seo ${s.seo}, LCP ${(result.lcp / 1000).toFixed(1)} s, CLS ${result.cls.toFixed(3)}`;
      record("lighthouse", path, problems.length ? "fail" : "pass", problems.length ? `${problems.join("; ")} (${summary})` : summary);
    } catch (error) {
      record("lighthouse", path, "fail", error.message);
    }
  }
}

// ---- Report --------------------------------------------------------------------------
function writeSummary() {
  const failed = results.filter((r) => r.status === "fail");
  const warned = results.filter((r) => r.status === "warn");
  const lines = [
    `## Site health: ${failed.length ? "❌ failing" : warned.length ? "⚠️ passing with warnings" : "✅ healthy"}`,
    "",
    `${SITE} · ${new Date().toISOString().replace("T", " ").slice(0, 16)} UTC · ${results.length} checks, ${failed.length} failed, ${warned.length} warnings`,
    "",
  ];
  if (lighthouseRows.length) {
    lines.push("| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |", "|---|---|---|---|---|---|---|---|");
    for (const r of lighthouseRows) {
      const s = r.scores;
      lines.push(`| ${r.path} | ${s.performance} | ${s.accessibility} | ${s["best-practices"]} | ${s.seo} | ${(r.lcp / 1000).toFixed(1)} s | ${r.cls.toFixed(3)} | ${Math.round(r.tbt)} ms |`);
    }
    lines.push("");
  }
  const notable = [...failed, ...warned];
  if (notable.length) {
    lines.push("| Status | Area | Check | Detail |", "|---|---|---|---|");
    for (const r of notable) lines.push(`| ${r.status} | ${r.area} | ${r.check} | ${r.detail} |`);
  } else {
    lines.push("All pages, redirects, security headers, the certificate and the inquiry function passed.");
  }
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`);
  for (const r of failed) console.log(`::error title=Site health::[${r.area}] ${r.check}: ${r.detail}`);
  return failed.length;
}

console.log(`Site health check for ${SITE}\n`);
await checkPages();
await checkRedirects();
await checkHeaders();
await checkCertificate();
await checkMisc();
if (!skipLighthouse) await checkLighthouse();
const failures = writeSummary();
console.log(`\n${results.length} checks, ${failures} failed.`);
process.exit(failures ? 1 : 0);
