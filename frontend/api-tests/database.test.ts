import { randomInt, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import sql from "mssql";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The API on a real SQL Server, from the form to the removal of someone's details. Skipped unless
 * TEST_SQLSERVER holds a connection string (GitHub sets it). The tests DELETE everything in that
 * database, so its name must end in _test; it is made when it does not exist.
 */
const CONNECTION = process.env.TEST_SQLSERVER;
if (process.env.GITHUB_ACTIONS && !CONNECTION) throw new Error("GitHub must run these tests: TEST_SQLSERVER is not set.");

const sendMail = vi.fn();
vi.mock("nodemailer", () => ({ createTransport: () => ({ sendMail }) }));

process.env.JWT_SECRET = "only-for-tests-".padEnd(48, "x");
if (CONNECTION) process.env.SQLSERVER_CONNECTION = CONNECTION;
const { handle } = await import("../server/router.js");
const { migrate, seedAdmin } = await import("../server/migrate.js");
const { closeDatabase, query, runScript } = await import("../server/db.js");
const { sendDueEmails } = await import("../server/outbox.js");

const ADMIN = { email: "admin@example.com", password: "First-Admin-Pass-1" };
const VISITOR = { fullName: "Test Visitor", mobileNumber: "98765 43210", email: "visitor@example.com", productInterestedIn: 0, consentAccepted: true };
// "Made-by-dotnet-1", hashed by ASP.NET Core Identity.
const FROM_DOTNET = "AQAAAAIAAYagAAAAEGLL7q5zrnPeXt2kJiEZo142oSGdwXsoktKQ+HD+X3K62KjwHWg76bwX+8t114OMWA==";

let later: Promise<unknown>[] = [];
interface Options { token?: string; ip?: string }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function call(method: string, path: string, body?: unknown, { token, ip }: Options = {}): Promise<{ status: number; data: any; headers: Headers }> {
  const headers: Record<string, string> = { "content-type": "application/json", "x-real-ip": ip ?? `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` };
  if (token) headers.authorization = `Bearer ${token}`;
  const request = new Request(`https://www.vedanshsoft.com${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const response = await handle(request, { later: (work) => void later.push(work) });
  const text = await response.text();
  return { status: response.status, headers: response.headers, data: response.headers.get("content-type")?.includes("json") ? JSON.parse(text) : text };
}
const signIn = async (user: { email: string; password: string }) => (await call("POST", "/api/auth/login", user)).data.token as string;
const submit = (change: object = {}, options: Options = {}) => call("POST", "/api/enquiries", { ...VISITOR, ...change }, options);
async function find(reference: string, token: string) {
  const { data } = await call("GET", `/api/enquiries?search=${reference}`, undefined, { token });
  expect(data.items).toHaveLength(1);
  return data.items[0];
}
async function newUser(role: "Admin" | "Staff", token: string) {
  const user = { email: `${randomUUID()}@example.com`, password: "Some-Password-1" };
  const { status, data } = await call("POST", "/api/admin/users", { ...user, displayName: role, role }, { token });
  expect(status).toBe(200);
  return { ...user, id: data.id as string, token: await signIn(user) };
}
const settle = async () => {
  await Promise.all(later);
  later = [];
};
const recipients = () => sendMail.mock.calls.map(([message]) => message.to);
/** Lets every limit run out, or only those that last less than an hour. */
const timePasses = (only = "") => query(`UPDATE RateLimits SET ExpiresAt = DATEADD(minute, -1, SYSUTCDATETIME()) ${only};`);
const ONLY_SHORT = "WHERE ExpiresAt < DATEADD(hour, 1, SYSUTCDATETIME())";

describe.skipIf(!CONNECTION)("the API on SQL Server", () => {
  let admin = "";

  beforeAll(async () => {
    const settings = sql.ConnectionPool.parseConnectionString(CONNECTION!);
    if (!/^[A-Za-z0-9_]+_test$/.test(settings.database ?? "")) throw new Error("TEST_SQLSERVER must name a database that ends in _test.");
    const master = await new sql.ConnectionPool({ ...settings, database: "master" }).connect();
    await master.query(`IF DB_ID(N'${settings.database}') IS NULL CREATE DATABASE [${settings.database}];`);
    await master.close();
    await migrate();
    await migrate(); // every script can run again
    for (const table of ["ContactEnquiries", "AspNetUsers", "AspNetRoles", "RateLimits"]) await query(`DELETE FROM ${table};`);
    Object.assign(process.env, { ADMIN_SEED_EMAIL: ADMIN.email, ADMIN_SEED_PASSWORD: ADMIN.password });
    await seedAdmin();
    await seedAdmin(); // does nothing the second time
    admin = await signIn(ADMIN);
    expect(admin).toBeTruthy();
  }, 120_000);

  beforeEach(async () => {
    await settle();
    sendMail.mockReset().mockResolvedValue({});
    process.env.GMAIL_APP_PASSWORD = "for tests";
    delete process.env.RETENTION_MONTHS;
    await query("DELETE FROM ContactEnquiries; DELETE FROM RateLimits;");
  });

  afterAll(async () => {
    await settle();
    await closeDatabase();
  });

  it("handles an inquiry from the form to the removal of its details", async () => {
    // The same form arriving several times at once is saved once.
    const form = { submissionKey: randomUUID(), privacyPolicyVersion: "2026-12-18", organizationName: "Green Park", city: "नागपुर", message: "Hello\nthere", utmSource: "google" };
    const answers = await Promise.all(Array.from({ length: 6 }, () => submit(form)));
    expect(answers.map((a) => a.status)).toEqual(Array(6).fill(200));
    const references = new Set(answers.map((a) => a.data.enquiryReferenceNumber));
    expect(references.size).toBe(1);
    const [reference] = references as Set<string>;
    await settle();
    expect(recipients().sort()).toEqual(["vedanshsoft@gmail.com", VISITOR.email]);

    const item = await find(reference, admin);
    expect(item).toMatchObject({ mobileNumber: "+919876543210", city: "नागपुर", status: 0, enquirySource: 0 });
    const url = `/api/enquiries/${item.enquiryId}`;
    const { data: lead } = await call("GET", url, undefined, { token: admin });
    expect(lead).toMatchObject({ message: "Hello\nthere", utmSource: "google", version: 0, notes: [], statusHistory: [], preferredContactMethod: null });
    expect(lead.createdAt).toMatch(/^\d{4}-.*Z$/);

    // The confirmation page never shows whose inquiry it is.
    const confirmation = await call("GET", `/api/enquiries/confirmation/${reference}`);
    expect(confirmation.data).toEqual({ enquiryReferenceNumber: reference, submittedAt: lead.createdAt, fullName: null, productInterestedIn: 0 });
    expect((await call("GET", "/api/enquiries/confirmation/VSS-20260101-ABCDEFGHJ")).status).toBe(404);

    // A follow-up date can be set and cleared; a change based on an old copy is refused.
    const set = await call("PUT", `${url}/follow-up`, { nextFollowUpDate: "2027-01-15", version: 0 }, { token: admin });
    expect(set.data).toMatchObject({ nextFollowUpDate: "2027-01-15T00:00:00.000Z", version: 1 });
    expect((await call("PUT", `${url}/follow-up`, { nextFollowUpDate: "2027-02-20", version: 0 }, { token: admin })).status).toBe(409);
    expect((await call("PATCH", `${url}/status`, { status: 5, closedReason: 1, version: 0 }, { token: admin })).status).toBe(409);
    expect((await call("PUT", `${url}/follow-up`, {}, { token: admin })).status).toBe(400);
    expect((await call("PUT", `${url}/follow-up`, { nextFollowUpDate: null }, { token: admin })).data.nextFollowUpDate).toBeNull();

    // History is written only for real changes, and only a closed lead has a reason.
    await call("PATCH", `${url}/status`, { status: 1, closedReason: 1 }, { token: admin });
    await call("PATCH", `${url}/status`, { status: 1 }, { token: admin });
    const closed = await call("PATCH", `${url}/status`, { status: 5, closedReason: 1 }, { token: admin });
    expect(closed.data).toMatchObject({ status: 5, closedReason: 1 });
    expect(closed.data.statusHistory).toMatchObject([
      { fromStatus: 1, toStatus: 5, closedReason: 1, changedBy: ADMIN.email },
      { fromStatus: 0, toStatus: 1, closedReason: null, changedBy: ADMIN.email },
    ]);
    const note = await call("POST", `${url}/notes`, { note: " Spoke to Test Visitor. " }, { token: admin });
    expect(note.data).toMatchObject({ note: "Spoke to Test Visitor.", createdBy: ADMIN.email });
    expect((await call("POST", `${url}/notes`, { note: "  " }, { token: admin })).status).toBe(400);

    // Removing the details leaves nothing that identifies the person.
    const removed = await call("POST", `${url}/anonymise`, undefined, { token: admin });
    expect(removed.data).toMatchObject({ fullName: "Details removed", mobileNumber: "", email: null, organizationName: null, city: null, message: null, notes: [] });
    expect(removed.data.anonymisedAt).toBeTruthy();
    expect((await call("POST", `${url}/anonymise`, undefined, { token: admin })).data.version).toBe(removed.data.version);
    expect((await call("POST", `${url}/notes`, { note: "x" }, { token: admin })).status).toBe(404);
    expect((await call("POST", "/api/enquiries/999999999/anonymise", undefined, { token: admin })).status).toBe(404);

    // The database itself refuses unknown values.
    await expect(query("UPDATE ContactEnquiries SET Status = 99;")).rejects.toThrow();
  });

  it("counts a quick repeat without a key once, and never saves a bot", async () => {
    const first = await submit();
    expect((await submit({ mobileNumber: "+919876543210", fullName: "Someone Else" })).data).toMatchObject({
      enquiryReferenceNumber: first.data.enquiryReferenceNumber,
      fullName: "Someone Else", // what was typed, not what is stored
    });
    expect((await submit({ productInterestedIn: 1 })).data.enquiryReferenceNumber).not.toBe(first.data.enquiryReferenceNumber);
    const bot = await submit({ mobileNumber: "9000000001", websiteUrl: "http://spam.example" });
    expect(bot.data.enquiryReferenceNumber).toMatch(/^VSS-/);
    expect((await call("GET", "/api/enquiries", undefined, { token: admin })).data.totalCount).toBe(2);
  });

  it("limits how often one address may use the form and the sign-in page", async () => {
    const ip = "203.0.113.7";
    const answers = await Promise.all(Array.from({ length: 7 }, (_, i) => submit({ mobileNumber: `900000000${i}` }, { ip })));
    expect(answers.map((a) => a.status).sort()).toEqual([200, 200, 200, 200, 200, 429, 429]);
    expect(Number(answers.find((a) => a.status === 429)!.headers.get("retry-after"))).toBeGreaterThan(500);
    expect((await submit({}, { ip: "203.0.113.8" })).status).toBe(200);

    for (let i = 0; i < 10; i++) expect((await call("POST", "/api/auth/login", { email: `nobody${i}@example.com`, password: "x" }, { ip })).status).toBe(401);
    expect((await call("POST", "/api/auth/login", ADMIN, { ip })).status).toBe(429);

    await timePasses();
    expect((await submit({ mobileNumber: "9000000009" }, { ip })).status).toBe(200); // the time is over
  });

  it("limits how many inquiries one address may send in a day", async () => {
    const ip = "203.0.113.9";
    for (let i = 0; i < 20; i++) {
      if (i % 5 === 0) await timePasses(ONLY_SHORT);
      expect((await submit({ mobileNumber: `90000000${10 + i}` }, { ip })).status).toBe(200);
    }
    await timePasses(ONLY_SHORT);
    const refused = await submit({}, { ip });
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get("retry-after"))).toBeGreaterThan(80_000);
  });

  it("searches, filters and pages", async () => {
    await submit({ fullName: "100% Ready_Homes", city: "Pune", mobileNumber: "9000000001" });
    await submit({ fullName: "O'Brien; DROP TABLE ContactEnquiries", city: "Nagpur", mobileNumber: "9000000002", productInterestedIn: 1, enquirySource: 3 });
    await submit({ fullName: "Third", city: "Nagpur", mobileNumber: "9000000003" });
    const names = async (filter: string) =>
      (await call("GET", `/api/enquiries?${filter}`, undefined, { token: admin })).data.items.map((i: { fullName: string }) => i.fullName);
    expect(await names("search=0%25 Ready_")).toEqual(["100% Ready_Homes"]);
    expect(await names("search=%25")).toEqual(["100% Ready_Homes"]);
    expect(await names("search=o'brien;")).toEqual(["O'Brien; DROP TABLE ContactEnquiries"]);
    expect(await names("city=nagpur&product=0&status=&source=")).toEqual(["Third"]);
    expect(await names("source=3")).toHaveLength(1);
    expect(await names("toDate=2020-01-01")).toEqual([]);
    expect(await names("fromDate=2020-01-01T00:00:00Z")).toHaveLength(3);
    const { data } = await call("GET", "/api/enquiries?page=2&pageSize=2", undefined, { token: admin });
    expect(data).toMatchObject({ totalCount: 3, page: 2, pageSize: 2, totalPages: 2 });
    expect(data.items.map((i: { fullName: string }) => i.fullName)).toEqual(["100% Ready_Homes"]);
  });

  it("shows the right numbers on the dashboard and exports safely", async () => {
    const ids: number[] = [];
    for (let i = 0; i < 4; i++) {
      const { data } = await submit({ mobileNumber: `900000001${i}`, fullName: i ? `Lead ${i}` : "=1+1" });
      ids.push((await find(data.enquiryReferenceNumber, admin)).enquiryId);
    }
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
    const followUp = (id: number, nextFollowUpDate: string) => call("PUT", `/api/enquiries/${id}/follow-up`, { nextFollowUpDate }, { token: admin });
    await followUp(ids[0], today);
    await followUp(ids[1], "2026-01-01");
    await followUp(ids[2], "2026-01-01");
    await call("PATCH", `/api/enquiries/${ids[2]}/status`, { status: 4 }, { token: admin }); // converted: no longer overdue
    const { data } = await call("GET", "/api/admin/dashboard-summary", undefined, { token: admin });
    expect(data).toMatchObject({
      totalEnquiries: 4, newEnquiries: 3, followUpsDueToday: 1, overdueFollowUps: 1,
      enquiriesByProduct: { SocietyManagementSoftware: 4 }, enquiriesByStatus: { New: 3, Converted: 1 }, enquiriesBySource: { Website: 4 },
    });
    expect(data.recentEnquiries).toHaveLength(4);

    const csv = await call("GET", "/api/admin/enquiries/export", undefined, { token: admin });
    expect(csv.headers.get("content-disposition")).toMatch(/^attachment; filename="enquiries-export-\d{8}-\d{6}\.csv"$/);
    const lines = csv.data.trim().split("\r\n");
    expect(lines).toHaveLength(5);
    expect(lines[4]).toMatch(/^VSS-[^,]+,\t=1\+1,\t\+919000000010,visitor@example\.com,,,SocietyManagementSoftware,New,\d{4}-\d\d-\d\d \d\d:\d\d:\d\dZ,,,,$/);
  });

  it("signs in only valid users and stops an address that keeps guessing, not the owner", async () => {
    const user = await newUser("Staff", admin);
    expect((await call("GET", "/api/auth/me", undefined, { token: user.token })).data).toEqual({ email: user.email, displayName: "Staff", roles: ["Staff"] });
    for (const token of [undefined, "abc", `${user.token.slice(0, -3)}abc`]) expect((await call("GET", "/api/auth/me", undefined, { token })).status).toBe(401);
    expect((await call("GET", "/api/enquiries")).status).toBe(401);

    const login = async (password: string, ip?: string, email = user.email.toUpperCase()) => (await call("POST", "/api/auth/login", { email, password }, { ip })).status;
    const [office, guesser, crowd] = ["203.0.113.20", "203.0.113.21", "203.0.113.22"];
    expect(await login(user.password, office)).toBe(200);
    for (let i = 0; i < 5; i++) expect(await login("wrong", guesser)).toBe(401);
    expect(await login(user.password, guesser)).toBe(429);
    expect(await login(user.password, office)).toBe(200);
    expect(await login(user.password, "203.0.113.23")).toBe(200);
    // SQL Server finds the account for a full-width "e" too, but it would have counts of its own.
    const spelling = user.email.replace("@e", "@\uff45");
    expect(await query("SELECT Id FROM AspNetUsers WHERE NormalizedUserName = @name;", { name: spelling.toUpperCase() })).toHaveLength(1);
    expect(await login(user.password, undefined, spelling)).toBe(401);
    await timePasses(ONLY_SHORT);
    expect(await login(user.password, guesser)).toBe(200);

    // Guesses sent at the same moment count too.
    const together = await Promise.all(Array.from({ length: 12 }, () => login("wrong", crowd)));
    expect(together.filter((status) => status === 401)).toHaveLength(5);
  });

  it("limits guesses from many addresses together, except where the account signed in before", async () => {
    const user = await newUser("Staff", admin);
    const login = async (email: string, password: string, ip: string) => {
      const { status, data } = await call("POST", "/api/auth/login", { email, password }, { ip });
      return [status, data.message];
    };
    const [office, elsewhere] = ["203.0.113.30", "203.0.113.31"];
    expect((await login(user.email, user.password, office))[0]).toBe(200);
    for (const email of [user.email, "nobody@example.com"]) expect(await login(email, "wrong", "203.0.113.32")).toEqual([401, "Invalid email or password."]);
    await query("UPDATE RateLimits SET Hits = 100 WHERE ExpiresAt BETWEEN DATEADD(hour, 23, SYSUTCDATETIME()) AND DATEADD(hour, 25, SYSUTCDATETIME());");
    expect((await login(user.email, user.password, elsewhere))[0]).toBe(429);
    expect((await login(user.email, user.password, office))[0]).toBe(200);
    // An account that does not exist gives the same answer.
    expect(await login("nobody@example.com", "wrong", elsewhere)).toEqual(await login(user.email, "wrong", elsewhere));
  });

  it("accepts an account made by the .NET backend", async () => {
    const user = await newUser("Staff", admin);
    await query("UPDATE AspNetUsers SET PasswordHash = @hash WHERE Id = @id;", { id: user.id, hash: FROM_DOTNET });
    expect(await signIn({ email: user.email, password: "Made-by-dotnet-1" })).toBeTruthy();
  });

  it("ends every session when a password changes or an account is disabled", async () => {
    const user = await newUser("Staff", admin);
    const me = async (token: string) => (await call("GET", "/api/auth/me", undefined, { token })).status;
    const change = (currentPassword: string, newPassword: string) => call("POST", "/api/auth/change-password", { currentPassword, newPassword }, { token: user.token });
    expect((await change("wrong", "Another-Pass-1")).data.errors).toEqual({ currentPassword: ["Incorrect password."] });
    expect((await change(user.password, "weakpassword")).status).toBe(400);
    const { data } = await change(user.password, "Another-Pass-1");
    expect([await me(user.token), await me(data.token)]).toEqual([401, 200]);

    const act = (id: string, action: string, body?: object) => call("POST", `/api/admin/users/${id}/${action}`, body, { token: admin });
    expect((await act(user.id, "disable")).status).toBe(204);
    expect(await me(data.token)).toBe(401);
    expect(await signIn({ email: user.email, password: "Another-Pass-1" })).toBeUndefined();
    expect((await act(user.id, "enable")).status).toBe(204);
    expect((await act(user.id, "reset-password", { newPassword: "Third-Password-1" })).status).toBe(204);
    expect(await signIn({ email: user.email, password: "Third-Password-1" })).toBeTruthy();

    const { data: users } = await call("GET", "/api/admin/users", undefined, { token: admin });
    const own = users.find((u: { email: string }) => u.email === ADMIN.email);
    expect(own.roles).toEqual(["Admin"]);
    expect((await act(own.id, "disable")).status).toBe(400);
    expect((await act(own.id, "reset-password", { newPassword: "Third-Password-1" })).status).toBe(400);
    expect((await act(randomUUID(), "disable")).status).toBe(404);
    expect((await call("POST", "/api/admin/users", { email: ADMIN.email.toUpperCase(), displayName: "x", role: "Staff", password: "Some-Password-1" }, { token: admin })).status).toBe(400);
  });

  it("ends only this session when someone logs out, also for a copy of its token", async () => {
    const user = await newUser("Staff", admin);
    const other = await signIn(user);
    const me = async (token: string) => (await call("GET", "/api/auth/me", undefined, { token })).status;
    const logOut = async () => (await call("POST", "/api/auth/logout", undefined, { token: user.token })).status;
    expect([await me(user.token), await me(other)]).toEqual([200, 200]);
    expect(await logOut()).toBe(204);
    expect([await me(user.token), await me(other), await logOut()]).toEqual([401, 200, 401]);
  });

  it("counts the different contacts each user has seen, for 90 days", async () => {
    const user = await newUser("Staff", admin);
    for (const mobileNumber of ["9000000001", "9000000002", "9000000003"]) await submit({ mobileNumber });
    const view = async (path: string) => {
      const { status, data } = await call("GET", path, undefined, { token: user.token });
      expect(status).toBe(200);
      return data;
    };
    const seen = async () => {
      const { data } = await call("GET", "/api/admin/users", undefined, { token: admin });
      const { contactsToday, contactsBusiestDay, busiestDay } = data.find((u: { id: string }) => u.id === user.id);
      return [contactsToday, contactsBusiestDay, busiestDay];
    };
    const today = `${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())}T00:00:00.000Z`;
    expect(await seen()).toEqual([0, null, null]);
    const page = "/api/enquiries?pageSize=2";
    const [first] = await Promise.all(Array.from({ length: 4 }, () => view(page))); // in several windows at once
    expect(await seen()).toEqual([2, 2, today]);
    const details = `/api/enquiries/${first.items[0].enquiryId}`;
    await view(details); // the same contact again
    expect(await seen()).toEqual([2, 2, today]);
    await view("/api/admin/dashboard-summary"); // shows the newest ten
    expect(await seen()).toEqual([3, 3, today]);

    await query("UPDATE ContactViews SET ViewedOn = DATEADD(day, -90, ViewedOn);");
    await view(details);
    await call("GET", "/api/jobs");
    expect((await seen()).slice(0, 2)).toEqual([1, 3]);
    await query("UPDATE ContactViews SET ViewedOn = DATEADD(day, -1, ViewedOn);");
    await call("GET", "/api/jobs");
    expect((await seen()).slice(0, 2)).toEqual([0, 1]);

    await call("GET", "/api/admin/enquiries/export", undefined, { token: admin });
    expect((await query("SELECT COUNT(*) AS total FROM ContactViews v JOIN AspNetUsers u ON u.Id = v.UserId WHERE u.Email = @email;", { email: ADMIN.email }))[0].total).toBe(3);
  });

  it("keeps staff out of administrator functions", async () => {
    const { token } = await newUser("Staff", admin);
    const { data } = await submit();
    const { enquiryId } = await find(data.enquiryReferenceNumber, token);
    for (const [method, path] of [
      ["GET", "/api/admin/enquiries/export"], ["GET", "/api/admin/users"], ["POST", "/api/admin/users"], ["POST", `/api/enquiries/${enquiryId}/anonymise`],
      ["POST", "/api/admin/users/x/disable"], ["POST", "/api/admin/users/x/enable"], ["POST", "/api/admin/users/x/reset-password"],
    ]) expect([path, (await call(method, path, method === "POST" ? {} : undefined, { token })).status]).toEqual([path, 403]);
  });

  it("sends each email once, tries failed ones again and gives up after five attempts", async () => {
    const due = () => query("UPDATE ContactEnquiries SET NextNotificationAttemptAt = DATEADD(minute, -1, SYSUTCDATETIME());");
    const state = async () => (await query("SELECT NotificationAttempts AS attempts, OwnerNotifiedAt AS owner, VisitorConfirmedAt AS visitor FROM ContactEnquiries;"))[0];
    sendMail.mockResolvedValueOnce({}).mockRejectedValue(new Error("mail server is down"));
    await submit();
    await settle();
    expect(await state()).toMatchObject({ attempts: 1, visitor: null, owner: expect.any(Date) });
    await sendDueEmails(); // not due yet
    expect(sendMail).toHaveBeenCalledTimes(2);

    // Several copies of the API at once: only the missing email goes out, once.
    await due();
    sendMail.mockReset().mockResolvedValue({});
    await Promise.all(Array.from({ length: 5 }, () => sendDueEmails()));
    expect(recipients()).toEqual([VISITOR.email]);
    expect((await state()).visitor).toBeInstanceOf(Date);

    await query("DELETE FROM ContactEnquiries;");
    sendMail.mockReset().mockRejectedValue(new Error("mail server is down"));
    await submit({ email: "" });
    await settle();
    for (let i = 0; i < 6; i++) {
      await due();
      await call("GET", "/api/jobs");
    }
    expect(sendMail).toHaveBeenCalledTimes(5);
    expect(await state()).toMatchObject({ attempts: 5, owner: null });
  });

  it("confirms once a day for each email address and tells us about every inquiry", async () => {
    await submit();
    await settle();
    await submit({ productInterestedIn: 1, email: VISITOR.email.toUpperCase(), fullName: "Someone else" });
    await settle();
    expect(recipients().sort()).toEqual(["vedanshsoft@gmail.com", "vedanshsoft@gmail.com", VISITOR.email].sort());
    await sendDueEmails(); // nothing is left to do
    expect(sendMail).toHaveBeenCalledTimes(3);
    await timePasses();
    await submit({ productInterestedIn: 2 });
    await settle();
    expect(recipients().filter((to) => to === VISITOR.email)).toHaveLength(2);
  });

  it("keeps emails about new inquiries waiting after too many in a day", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await submit({ email: "" });
    await settle();
    await query("UPDATE RateLimits SET Hits = 150;");
    expect((await submit({ email: "", mobileNumber: "9000000002" })).status).toBe(200); // saved all the same
    await settle();
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^CRITICAL: too many inquiries/));
    await timePasses();
    await query("UPDATE ContactEnquiries SET NextNotificationAttemptAt = NULL;");
    await sendDueEmails();
    expect(sendMail).toHaveBeenCalledTimes(2);
    log.mockRestore();
  });

  it("never writes a visitor's email address to the log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    sendMail.mockResolvedValueOnce({}).mockRejectedValue(Object.assign(new Error(`550 <${VISITOR.email}> is unknown`), { code: "EENVELOPE", responseCode: 550 }));
    await submit();
    await settle();
    expect(log.mock.calls.flat().join()).toMatch(/failed \(attempt 1\); it will be tried again\. EENVELOPE 550$/);
    expect(log.mock.calls.flat().join()).not.toContain(VISITOR.email);
    log.mockRestore();
  });

  it("saves the inquiry when email is not set up, and does not email old ones", async () => {
    delete process.env.GMAIL_APP_PASSWORD;
    expect((await submit()).status).toBe(200);
    await settle();
    await query("UPDATE ContactEnquiries SET CreatedAt = DATEADD(hour, -49, SYSUTCDATETIME());");
    process.env.GMAIL_APP_PASSWORD = "for tests";
    await sendDueEmails();
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("removes old details only when a period is set, and only from closed inquiries", async () => {
    for (const mobileNumber of ["9000000001", "9000000002", "9000000003"]) await submit({ mobileNumber });
    await query(`UPDATE ContactEnquiries SET Status = 5, UpdatedAt = DATEADD(month, -13, SYSUTCDATETIME()) WHERE MobileNumber = '+919000000001';
                 UPDATE ContactEnquiries SET Status = 5 WHERE MobileNumber = '+919000000002';
                 UPDATE ContactEnquiries SET UpdatedAt = DATEADD(month, -13, SYSUTCDATETIME()) WHERE MobileNumber = '+919000000003';`);
    const removed = async () => (await query("SELECT COUNT(*) AS total FROM ContactEnquiries WHERE AnonymisedAt IS NOT NULL;"))[0].total;
    await call("GET", "/api/jobs");
    expect(await removed()).toBe(0);
    process.env.RETENTION_MONTHS = "12";
    await call("GET", "/api/jobs");
    expect(await removed()).toBe(1);
  });

  it("reports whether it is healthy", async () => {
    expect((await call("GET", "/api/health")).data.status).toBe("healthy");
  });

  it("links notes and status changes to the user who made them, and refuses wrong links and reasons", async () => {
    const { enquiryId } = await find((await submit()).data.enquiryReferenceNumber, admin);
    expect((await call("PATCH", `/api/enquiries/${enquiryId}/status`, { status: 5, closedReason: 1 }, { token: admin })).status).toBe(200);
    expect((await call("POST", `/api/enquiries/${enquiryId}/notes`, { note: "Too expensive." }, { token: admin })).status).toBe(200);
    const [links] = await query(`SELECT (SELECT u.Email FROM EnquiryNotes n JOIN AspNetUsers u ON u.Id = n.CreatedByUserId) AS note,
      (SELECT u.Email FROM EnquiryStatusHistory h JOIN AspNetUsers u ON u.Id = h.ChangedByUserId) AS statusChange;`);
    expect(links).toEqual({ note: ADMIN.email, statusChange: ADMIN.email });
    await expect(query("UPDATE ContactEnquiries SET AssignedTo = N'nobody';")).rejects.toThrow("FK_ContactEnquiries_AspNetUsers_AssignedTo");
    await expect(query("UPDATE EnquiryStatusHistory SET ToStatus = 1;")).rejects.toThrow("CK_EnquiryStatusHistory_ReasonNeedsClosed");
  });

  // Keep this one last: it makes all tables again.
  it("brings a database of the first .NET version up to date and keeps what is in it", async () => {
    await query(`DROP TABLE IF EXISTS ContactViews, EnquiryStatusHistory, EnquiryNotes, ContactEnquiries, AspNetRoleClaims, AspNetUserClaims, AspNetUserLogins,
                   AspNetUserRoles, AspNetUserTokens, AspNetUsers, AspNetRoles, RateLimits, __EFMigrationsHistory;`);
    const base = await readFile(new URL("../server/database/001-base.sql", import.meta.url), "utf8");
    await runScript(base.split(/^GO\s*$/m).slice(0, 3)); // the tables as they were in October 2026
    await query(`INSERT INTO AspNetUsers (Id, UserName, NormalizedUserName, Email, NormalizedEmail, CreatedAt, EmailConfirmed, PhoneNumberConfirmed, TwoFactorEnabled, LockoutEnabled, AccessFailedCount)
        VALUES (N'old-user', N'old@example.com', N'OLD@EXAMPLE.COM', N'old@example.com', N'OLD@EXAMPLE.COM', '2026-10-17', 1, 0, 0, 1, 0);
      INSERT INTO ContactEnquiries (EnquiryReferenceNumber, FullName, MobileNumber, Email, ProductInterestedIn, ConsentAccepted, EnquirySource, Status, UpdatedAt)
        VALUES (N'VSS-20261017-ABCDEFGHJ', N'Early Visitor', N'+919876543210', N'early@example.com', 1, 1, 0, 1, '2026-10-17');
      INSERT INTO EnquiryNotes (EnquiryId, Note, CreatedBy, CreatedAt) SELECT EnquiryId, N'First call', N'old@example.com', '2026-10-17' FROM ContactEnquiries;`);
    await migrate();
    const rows = await query(`SELECT c.FullName AS name, c.Status AS status, c.Version AS version, IIF(c.OwnerNotifiedAt IS NULL, 0, 1) AS emailed, n.Note AS note, n.CreatedByUserId AS writer
      FROM ContactEnquiries c JOIN EnquiryNotes n ON n.EnquiryId = c.EnquiryId;`);
    expect(rows).toEqual([{ name: "Early Visitor", status: 1, version: 0, emailed: 1, note: "First call", writer: "old-user" }]);
  });
});
