// @ts-check
import { recordContactViews } from "./contactViews.js";
import { query } from "./db.js";
import { CLOSED_REASONS, PRODUCTS, STATUSES } from "./enums.js";

const HEADINGS =
  "Reference,FullName,Mobile,Email,Organization,City,Product,Status,CreatedAt,ClosedReason,UtmSource,UtmMedium,UtmCampaign";

/**
 * One value of the file. Visitors choose these texts, and a spreadsheet runs a text that starts
 * like a formula, so such a text gets a tab in front.
 */
export function csvValue(/** @type {unknown} */ value) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `\t${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Every inquiry as a CSV file. */
export async function exportCsv(/** @type {import("./auth.js").User} */ admin) {
  const rows = await query(
    `SELECT EnquiryId, EnquiryReferenceNumber, FullName, MobileNumber, Email, OrganizationName, City, ProductInterestedIn, Status, CreatedAt,
       ClosedReason, UtmSource, UtmMedium, UtmCampaign
     FROM ContactEnquiries ORDER BY CreatedAt DESC, EnquiryId DESC;`
  );
  await recordContactViews(admin, rows.map((r) => r.EnquiryId));
  const lines = rows.map((r) =>
    [
      r.EnquiryReferenceNumber,
      r.FullName,
      r.MobileNumber,
      r.Email,
      r.OrganizationName,
      r.City,
      PRODUCTS[r.ProductInterestedIn]?.key,
      STATUSES[r.Status],
      r.CreatedAt.toISOString().replace("T", " ").replace(/\.\d+Z$/, "Z"),
      CLOSED_REASONS[r.ClosedReason],
      r.UtmSource,
      r.UtmMedium,
      r.UtmCampaign,
    ]
      .map(csvValue)
      .join(",")
  );
  const stamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
  // The invisible first character tells Excel that the file is UTF-8, so Hindi names stay readable.
  return new Response(`\uFEFF${[HEADINGS, ...lines].join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="enquiries-export-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
