// @ts-check
import { recordContactViews } from "./contactViews.js";
import { query } from "./db.js";
import { CLOSED_REASONS, PRODUCTS, STATUSES } from "./enums.js";

const HEADINGS =
  "Reference,FullName,Mobile,Email,Organization,City,Product,Status,CreatedAt,ClosedReason,UtmSource,UtmMedium,UtmCampaign";

/**
 * One value of the file, in quotes. Visitors choose these texts, and a spreadsheet runs a text that
 * starts like a formula, so such a text gets an apostrophe in front. The same after a semicolon, where
 * some computers start the next cell. The last four signs are the wide ones of East Asian keyboards.
 * @param {unknown} value
 * @param {string} [guard]
 */
export function csvValue(value, guard = "'") {
  const text = String(value ?? "").replace(/(^|[;\t\r\n])(?=\s*[=+\-@\uff1d\uff0b\uff0d\uff20])/g, `$1${guard}`);
  return `"${text.replaceAll('"', '""')}"`;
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
      csvValue(r.EnquiryReferenceNumber),
      csvValue(r.FullName),
      csvValue(r.MobileNumber, "\t"), // nobody sees the tab, and a spreadsheet keeps the + of the number
      csvValue(r.Email),
      csvValue(r.OrganizationName),
      csvValue(r.City),
      csvValue(PRODUCTS[r.ProductInterestedIn]?.key),
      csvValue(STATUSES[r.Status]),
      csvValue(r.CreatedAt.toISOString().replace("T", " ").replace(/\.\d+Z$/, "Z")),
      csvValue(CLOSED_REASONS[r.ClosedReason]),
      csvValue(r.UtmSource),
      csvValue(r.UtmMedium),
      csvValue(r.UtmCampaign),
    ].join(",")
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
