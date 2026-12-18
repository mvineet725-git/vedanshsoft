#!/usr/bin/env node
/**
 * Performance budget for the first page load, run in CI after `npm run build`.
 *
 * Measures the gzip size of the JavaScript and CSS that dist/index.html loads up front
 * (lazy-loaded chunks such as the inquiry form are not counted) and fails when either
 * is over budget, so a heavy new dependency is caught before it reaches the live site.
 *
 * Baseline (18 Dec 2026): entry JS 109.0 KB gzip (main chunk 91.8 KB + the shared React chunk
 * 17.2 KB that index.html modulepreloads), entry CSS 9.3 KB gzip. The budgets leave about 10%
 * headroom. Raise one only on purpose, with a note in the commit saying why the weight is worth it.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const BUDGET_KB = { js: 120, css: 12 };

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const html = readFileSync(join(dist, "index.html"), "utf8");
const entryFiles = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(js|css))"/g)].map((m) => ({ path: m[1], type: m[2] }));
if (!entryFiles.some((f) => f.type === "js")) {
  console.error("check-bundle-size: no entry script found in dist/index.html; run the build first.");
  process.exit(1);
}

const totals = { js: 0, css: 0 };
for (const file of entryFiles) {
  const gzipKb = gzipSync(readFileSync(join(dist, file.path))).length / 1024;
  totals[file.type] += gzipKb;
  console.log(`${file.path}: ${gzipKb.toFixed(1)} KB gzip`);
}

let failed = false;
for (const type of ["js", "css"]) {
  const over = totals[type] > BUDGET_KB[type];
  failed ||= over;
  const line = `Entry ${type.toUpperCase()}: ${totals[type].toFixed(1)} KB gzip (budget ${BUDGET_KB[type]} KB)`;
  console.log(over ? `::error title=Performance budget::${line}` : `OK  ${line}`);
}
process.exit(failed ? 1 : 0);
