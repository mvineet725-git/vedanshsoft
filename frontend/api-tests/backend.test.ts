import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ownerEmail, visitorEmail } from "../server/emails.js";
import { newReference, todayInIndia } from "../server/enquiries.js";
import { csvValue } from "../server/export.js";
import { HttpError, check, readBody } from "../server/http.js";
import { isRefusedAddress } from "../server/mail.js";
import { mailbox } from "../server/outbox.js";
import { hashPassword, passwordProblems, verifyPassword } from "../server/passwords.js";
import { normalizePhone } from "../server/phone.js";
import { handle } from "../server/router.js";
import { enquirySchema, followUpSchema, searchSchema } from "../server/schemas.js";

// The parts of the API that need no database. database.test.ts covers the rest on SQL Server.

/** Counts the work of checking a password. */
const work = vi.hoisted(() => ({ iterations: 0 }));
vi.mock("node:crypto", async (original) => {
  const crypto = await original<typeof import("node:crypto")>();
  const pbkdf2: typeof crypto.pbkdf2 = (password, salt, iterations, ...rest) => {
    work.iterations += iterations;
    crypto.pbkdf2(password, salt, iterations, ...rest);
  };
  return { ...crypto, default: crypto, pbkdf2 };
});

const VALID = { fullName: "Test Visitor", mobileNumber: "98765 43210", productInterestedIn: 0, consentAccepted: true };

function errorsOf(schema: Parameters<typeof check>[0], value: unknown) {
  try {
    check(schema, value);
  } catch (error) {
    return Object.keys((error as { body: { errors: object } }).body.errors);
  }
  return [];
}

describe("passwords", () => {
  // Made by PasswordHasher in ASP.NET Core Identity, which the earlier backend used.
  const FROM_DOTNET = "AQAAAAIAAYagAAAAEGLL7q5zrnPeXt2kJiEZo142oSGdwXsoktKQ+HD+X3K62KjwHWg76bwX+8t114OMWA==";

  it("accepts passwords saved by the .NET backend", async () => {
    expect(await verifyPassword("Made-by-dotnet-1", FROM_DOTNET)).toBe(true);
    expect(await verifyPassword("made-by-dotnet-1", FROM_DOTNET)).toBe(false);
  });

  it("accepts only the right password, and never a missing or damaged hash", async () => {
    const hash = await hashPassword("Correct-Horse-1");
    expect(hash).not.toBe(await hashPassword("Correct-Horse-1"));
    expect(await verifyPassword("Correct-Horse-1", hash)).toBe(true);
    for (const stored of [null, "", "AQ==", "not a hash", hash.slice(0, 20)]) expect(await verifyPassword("Correct-Horse-1", stored)).toBe(false);
  });

  it("does the same work for every account, known or not, so the time it takes shows nothing", async () => {
    const own = await hashPassword("Correct-Horse-1");
    await verifyPassword("x", null); // the first time also prepares the hash for unknown accounts
    for (const stored of [own, FROM_DOTNET, null]) {
      work.iterations = 0;
      expect(await verifyPassword("x", stored)).toBe(false);
      expect(work.iterations).toBe(210_000);
    }
  });

  it("explains what a weak password is missing", () => {
    expect(passwordProblems("Long-Enough-1", "asha.example@example.com")).toEqual([]);
    expect(passwordProblems("short", "a@example.com")).toHaveLength(4);
    for (const easy of ["Password@1", "Vedansh@123", "SocietySphere#9", "My-Qwerty-77", "Asha.Example-1"]) {
      expect([easy, passwordProblems(easy, "asha.example@example.com")]).toEqual([easy, [expect.stringContaining("what others try first")]]);
    }
    expect(passwordProblems("Bananas-And-1", "ana@example.com")).toEqual([]); // a short name is part of many words
  });
});

describe("mobile numbers", () => {
  it.each([
    ["9876543210", "+919876543210"],
    ["+91 98765-43210", "+919876543210"],
    ["098765 43210", "+919876543210"],
    ["919876543210", "+919876543210"],
    ["\u202a+91 98765 43210\u202c", "+919876543210"],
    ["+1 (415) 555-0132", "+14155550132"],
    ["12345", null],
    ["5876543210", null],
    ["+91 98765 4321O", null],
  ])("%s becomes %s", (raw, expected) => expect(normalizePhone(raw)).toBe(expected));
});

describe("what a request may contain", () => {
  it("trims, turns blank into nothing and stores one phone format", () => {
    const saved = check(enquirySchema, { ...VALID, fullName: "  Test\r\nVisitor ", city: "  ", email: "", message: " Line 1\nLine 2 " });
    expect(saved).toMatchObject({ fullName: "Test Visitor", mobileNumber: "+919876543210", city: null, email: null, message: "Line 1\nLine 2", enquirySource: 0 });
  });

  it.each([
    [{ consentAccepted: false }, "consentAccepted"],
    [{ consentAccepted: "true" }, "consentAccepted"],
    [{ fullName: "   " }, "fullName"],
    [{ fullName: "x".repeat(121) }, "fullName"],
    [{ mobileNumber: "12345" }, "mobileNumber"],
    [{ email: "a@b" }, "email"],
    [{ productInterestedIn: 4 }, "productInterestedIn"],
    [{ productInterestedIn: undefined }, "productInterestedIn"],
    [{ preferredContactMethod: 3 }, "preferredContactMethod"],
    [{ enquirySource: -1 }, "enquirySource"],
    [{ message: "x".repeat(2001) }, "message"],
    [{ submissionKey: "1; DROP TABLE" }, "submissionKey"],
  ])("refuses %j", (change, field) => expect(errorsOf(enquirySchema, { ...VALID, ...change })).toEqual([field]));

  it("clears a follow-up date only when asked to", () => {
    expect(errorsOf(followUpSchema, {})).toEqual(["nextFollowUpDate"]);
    expect(errorsOf(followUpSchema, { nextFollowUpDate: "2027-02-30" })).toEqual(["nextFollowUpDate"]);
    expect(check(followUpSchema, { nextFollowUpDate: null })).toEqual({ nextFollowUpDate: null });
  });

  it("keeps pages within limits", () => {
    expect(check(searchSchema, { page: "-3", pageSize: "5000" })).toMatchObject({ page: 1, pageSize: 100 });
    expect(check(searchSchema, { page: "x" })).toMatchObject({ page: 1, pageSize: 20 });
    expect(errorsOf(searchSchema, { status: "1 OR 1=1" })).toEqual(["status"]);
  });

  it("accepts only JSON of a reasonable size", async () => {
    const send = (body: string, type = "application/json") =>
      readBody(new Request("http://localhost/", { method: "POST", body, headers: { "content-type": type } }), enquirySchema).catch((e: HttpError) => e.status);
    expect(await send(JSON.stringify(VALID), "application/json; charset=utf-8")).toMatchObject({ fullName: "Test Visitor" });
    // A browser sends "text/plain" to another website without asking it first, whatever follows it.
    for (const type of ["text/plain", "text/plain; application/json", "application/jsonp"]) expect(await send(JSON.stringify(VALID), type)).toBe(415);
    expect(await send("{")).toBe(400);
    expect(await send(JSON.stringify({ ...VALID, message: "x".repeat(20_000) }))).toBe(413);
  });
});

describe("texts", () => {
  const enquiry = {
    reference: "VSS-20261222-ABCDEFGHJ", fullName: "Test Visitor", mobileNumber: "+919876543210", email: null, organizationName: null,
    city: "Nagpur", product: 0, contactMethod: 2, message: null, source: 1, createdAt: new Date("2026-12-22T20:00:00Z"),
  };

  it("uses the final product names and India's time in emails", () => {
    expect(ownerEmail(enquiry).subject).toBe("New Inquiry [VSS-20261222-ABCDEFGHJ] - SocietySphere");
    expect(ownerEmail(enquiry).text).toContain("23 Dec 2026, 1:30 am IST");
    expect(visitorEmail(enquiry).subject).toBe("We received your SocietySphere inquiry - Reference VSS-20261222-ABCDEFGHJ");
    expect(visitorEmail({ ...enquiry, product: 3 }).subject).toBe("We received your inquiry - Reference VSS-20261222-ABCDEFGHJ");
  });

  it("repeats nothing in the visitor's email that someone typed in the form", () => {
    const typed = { fullName: "You won http://scam.example", organizationName: "You won", city: "You won", message: "You won", email: "victim@example.com" };
    expect(visitorEmail({ ...enquiry, ...typed })).toEqual(visitorEmail(enquiry));
  });

  it("makes references that cannot be guessed or misread", () => {
    const references = Array.from({ length: 200 }, () => newReference(new Date("2026-12-22T06:00:00Z")));
    expect(new Set(references).size).toBe(200);
    for (const reference of references) expect(reference).toMatch(/^VSS-20261222-[A-HJ-NP-Z2-9]{9}$/);
  });

  it("stops a spreadsheet from running a visitor's text as a formula", () => {
    expect(csvValue('=HYPERLINK("http://x","y")')).toBe(`"'=HYPERLINK(""http://x"",""y"")"`);
    expect(csvValue("+919876543210", "\t")).toBe('"\t+919876543210"');
    // Where a semicolon starts a new cell, the text after it must not start like a formula either.
    expect(csvValue("x;=1+1; @SUM(1)")).toBe(`"x;'=1+1;' @SUM(1)"`);
    for (const start of [" =1", "\t=1", "\r=1", "\uff1d1"]) expect(csvValue(start)).toBe(`"'${start}"`);
    for (const harmless of ["Green Park, Nagpur", "A-1; B+C", "me@example.com"]) expect(csvValue(harmless)).toBe(`"${harmless}"`);
    expect(csvValue(null)).toBe('""');
  });

  it("counts all spellings of one mailbox together", () => {
    for (const email of ["Vis.Itor@gmail.com", "visitor+1@gmail.com", "v.i.s.i.t.o.r+x+y@googlemail.com"]) expect(mailbox(email)).toBe("visitor@gmail.com");
    expect(mailbox("First.Last+news@Example.com")).toBe("first.last@example.com");
  });

  it("knows an address that is refused for good from a passing problem", () => {
    const refused = (change: object) => isRefusedAddress({ code: "EENVELOPE", command: "RCPT TO", responseCode: 550, ...change });
    expect(refused({})).toBe(true);
    expect(refused({ command: "API", responseCode: undefined })).toBe(true);
    // The mailbox is busy, our own account is refused, or the server is down: a later try may work.
    for (const passing of [{ responseCode: 450 }, { command: "MAIL FROM" }, { command: "DATA" }, { code: "ECONNECTION" }]) expect([passing, refused(passing)]).toEqual([passing, false]);
    expect(isRefusedAddress(undefined)).toBe(false);
  });

  it("uses India's date for follow-ups", () => {
    expect(todayInIndia(new Date("2026-12-22T18:29:59Z")).toISOString()).toBe("2026-12-22T00:00:00.000Z");
    expect(todayInIndia(new Date("2026-12-22T18:30:00Z")).toISOString()).toBe("2026-12-23T00:00:00.000Z");
  });
});

describe("without a database", () => {
  const call = (method: string, path: string) => handle(new Request(`http://localhost${path}`, { method }), { later: () => {} });
  const saved = process.env.SQLSERVER_CONNECTION;
  afterEach(() => {
    if (saved === undefined) delete process.env.SQLSERVER_CONNECTION;
    else process.env.SQLSERVER_CONNECTION = saved;
  });

  it("answers clearly instead of failing", async () => {
    delete process.env.SQLSERVER_CONNECTION;
    expect((await call("POST", "/api/enquiries")).status).toBe(503);
    expect((await call("GET", "/api/health")).status).toBe(503);
    expect((await call("GET", "/api/jobs")).status).toBe(200);
    expect((await call("GET", "/api/enquiries/1/unknown")).status).toBe(404);
    expect((await call("DELETE", "/api/enquiries/1")).status).toBe(405);
  });
});

/** What Vercel answers an address with when no file or function has that name. */
function target(path: string) {
  const { rewrites } = JSON.parse(readFileSync("vercel.json", "utf8")) as { rewrites: { source: string; destination: string }[] };
  return rewrites.find(({ source }) => new RegExp(`^${source}$`).test(path))?.destination;
}

it("Vercel sends every address of the API to the function, and nothing else", () => {
  const router = readFileSync("server/router.js", "utf8");
  const addresses = [...router.matchAll(/^ {2}\["[A-Z]+", ["`](\/api\/[^"`]+)["`]/gm)].map(([, address]) => address.replace(/\$\{.*?\}|\(.*?\)/g, "1"));
  expect(addresses.length).toBeGreaterThan(15);
  for (const address of addresses) expect([address, target(address)]).toEqual([address, "/api/backend"]);
  for (const other of ["/api/inquiry", "/api/inquiry-health", "/admin/enquiries"]) expect(target(other)).not.toBe("/api/backend");
});

it("Vercel answers a page address with the website, but not a missing file or API address", () => {
  const pages = [...readFileSync("public/sitemap.xml", "utf8").matchAll(/<loc>https:\/\/www\.vedanshsoft\.com([^<]*)/g)].map(([, page]) => page);
  expect(pages.length).toBeGreaterThan(20);
  // "/contact." is a link at the end of a sentence. That visitor still gets the website.
  for (const page of [...pages, "/admin/enquiries/5", "/no-such-page", "/contact."]) expect([page, target(page)]).toEqual([page, "/index.html"]);
  for (const missing of ["/assets/index-old.js", "/api/no-such-address", "/.env", "/.git/config", "/backup.zip", "/wp-login.php"]) {
    expect([missing, target(missing)]).toEqual([missing, undefined]);
  }
});
