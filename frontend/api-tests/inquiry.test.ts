import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Captures what the function would send instead of contacting a mail server.
const sendMail = vi.fn();
const verify = vi.fn();
const createTransport = vi.fn(() => ({ sendMail, verify }));
vi.mock("nodemailer", () => ({ createTransport }));

const { GET, POST } = await import("../api/inquiry.js");
const freshHealthCheck = async () => {
  vi.resetModules();
  return (await import("../api/inquiry-health.js")).GET;
};

const valid = {
  productInterestedIn: 0,
  organizationName: "Green Park Residency",
  organizationType: "Cooperative Housing Society",
  city: "Nagpur",
  fullName: "Test Person",
  mobileNumber: "9876543210",
  email: "test.person@example.com",
  preferredContactMethod: 2,
  message: "Need maintenance billing\r\nand notices.\u0007",
  consentAccepted: true,
  websiteUrl: "",
  source: 1,
  campaign: "new-year-offer",
};

let ip = 0;
function post(body: unknown, headers: Record<string, string> = {}, handler = POST) {
  return handler(
    new Request("https://www.vedanshsoft.com/api/inquiry", {
      method: "POST",
      headers: {
        host: "www.vedanshsoft.com",
        origin: "https://www.vedanshsoft.com",
        "content-type": "application/json",
        "x-real-ip": `10.0.0.${++ip}`,
        ...headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );
}

beforeEach(() => {
  sendMail.mockReset().mockResolvedValue({});
  verify.mockReset().mockResolvedValue(true);
  createTransport.mockClear();
  process.env.GMAIL_APP_PASSWORD = "abcd efgh ijkl mnop";
  delete process.env.GMAIL_USER;
  delete process.env.INQUIRY_NOTIFY_TO;
});
afterEach(() => {
  delete process.env.GMAIL_APP_PASSWORD;
  vi.unstubAllEnvs();
});

/** GMAIL_APP_PASSWORD before the email is set up: empty, or the password of the account, which Gmail refuses here. */
const NO_APP_PASSWORD = ["", "My-Own-Gmail-Password"];

describe("POST /api/inquiry", () => {
  it("emails a valid inquiry to the business inbox only", async () => {
    const response = await post(valid);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });

    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: "vedanshsoft@gmail.com", pass: "abcdefghijklmnop" } })
    );
    const mail = sendMail.mock.calls[0][0];
    expect(mail.to).toBe("vedanshsoft@gmail.com");
    expect(mail.replyTo).toBe("test.person@example.com");
    expect(mail.subject).toBe("[Website] SocietySphere demo inquiry from Test Person");
    for (const line of [
      "Product: SocietySphere",
      "Category: Society Management System",
      "Organization: Green Park Residency",
      "City: Nagpur",
      "Mobile: 9876543210",
      "Preferred contact: WhatsApp",
      "Requirements:\nNeed maintenance billing\nand notices.",
      "Campaign: new-year-offer",
      "https://wa.me/919876543210",
      "from the Contact Page form",
    ]) {
      expect(mail.text).toContain(line);
    }
    expect(mail.text).not.toContain("\u0007");
  });

  it.each([
    ["98765 43210", "9876543210"],
    ["+91 98765 43210", "+919876543210"],
    ["09876543210", "9876543210"],
  ])("accepts the mobile number %s and links to WhatsApp correctly", async (mobileNumber, cleaned) => {
    expect((await post({ ...valid, mobileNumber })).status).toBe(200);
    const { text } = sendMail.mock.calls[0][0];
    expect(text).toContain(`Mobile: ${cleaned}\n`);
    expect(text).toContain("https://wa.me/919876543210\n");
  });

  it.each([
    ["too long", "c".repeat(500), `Campaign: ${"c".repeat(200)}\n`],
    ["not text", 42, null],
    ["missing", undefined, null],
  ])("still sends the inquiry when the campaign is %s", async (_name, campaign, line) => {
    expect((await post({ ...valid, campaign })).status).toBe(200);
    const { text } = sendMail.mock.calls[0][0];
    if (line) expect(text).toContain(line);
    else expect(text).not.toContain("Campaign:");
  });

  it("keeps a header-injection attempt on one line and sends to one recipient", async () => {
    await post({ ...valid, fullName: "Test Person\r\nBcc: someone@example.com", email: "", productInterestedIn: 2 });
    const mail = sendMail.mock.calls[0][0];
    expect(mail.subject).toBe("[Website] Inquiry from Test Person Bcc: someone@example.com");
    expect(mail.bcc).toBeUndefined();
    expect(mail.replyTo).toBeUndefined();
  });

  it.each(NO_APP_PASSWORD)("answers 503 and sends nothing until there is an app password (%j)", async (password) => {
    process.env.GMAIL_APP_PASSWORD = password;
    const response = await post(valid);
    expect(response.status).toBe(503);
    expect(createTransport).not.toHaveBeenCalled();
  });

  it("quietly accepts bot submissions with the honeypot filled, without sending", async () => {
    const response = await post({ ...valid, websiteUrl: "http://spam.example" });
    expect(response.status).toBe(200);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it.each([
    ["no Origin", { origin: "" }, 403],
    ["another site's Origin", { origin: "https://evil.example" }, 403],
    ["a non-JSON body type", { "content-type": "text/plain" }, 415],
    ["a non-JSON body type that names JSON", { "content-type": "text/plain; application/json" }, 415],
  ])("rejects %s", async (_name, headers, status) => {
    const response = await post(valid, headers);
    expect(response.status).toBe(status);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("rejects invalid details and names the fields", async () => {
    const response = await post({ ...valid, fullName: "", mobileNumber: "12345", consentAccepted: false, productInterestedIn: 7 });
    expect(response.status).toBe(400);
    expect((await response.json()).fields).toEqual(
      expect.arrayContaining(["fullName", "mobileNumber", "consentAccepted", "productInterestedIn"])
    );
  });

  it("rejects bodies that are too large or not JSON", async () => {
    expect((await post({ ...valid, message: "x".repeat(20_000) })).status).toBe(413);
    expect((await post("{not json")).status).toBe(400);
  });

  it("reports a mail failure as 502", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    sendMail.mockRejectedValue(Object.assign(new Error("Mailbox unavailable"), { responseCode: 550 }));
    expect((await post(valid)).status).toBe(502);
    expect(sendMail).toHaveBeenCalledTimes(1);

    sendMail.mockClear().mockRejectedValue(new Error("Connection timeout"));
    expect((await post(valid)).status).toBe(502);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  it("sends the inquiry on a second try after a temporary mail failure", async () => {
    sendMail.mockRejectedValueOnce(Object.assign(new Error("Try again later"), { responseCode: 421 }));
    expect((await post(valid)).status).toBe(200);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  it("limits one IP to 5 requests in 10 minutes", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await post("{bad", { "x-real-ip": "10.9.9.9" })).status);
    expect(statuses).toEqual([400, 400, 400, 400, 400, 429]);
  });

  describe("in 24 hours", () => {
    const start = new Date("2026-12-22T06:00:00Z").getTime();
    beforeEach(() => vi.useFakeTimers({ toFake: ["Date"], now: start }));
    afterEach(() => vi.useRealTimers());

    it("limits one IP to 20 requests", async () => {
      const send = async () => (await post("{bad", { "x-real-ip": "10.8.8.8" })).status;
      for (let i = 0; i < 20; i++) {
        vi.setSystemTime(start + i * 5 * 60_000);
        expect(await send()).toBe(400);
      }
      vi.setSystemTime(start + 12 * 60 * 60_000);
      expect(await send()).toBe(429);
      vi.setSystemTime(start + 24 * 60 * 60_000);
      expect(await send()).toBe(400);
    });

    it("sends at most 100 emails for all visitors together", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.resetModules();
      const fresh = await import("../api/inquiry.js");
      const send = async (from: number) => (await post(valid, { "x-real-ip": `10.7.7.${from}` }, fresh.POST)).status;
      for (let i = 0; i < 100; i++) expect(await send(i)).toBe(200);
      expect(await send(100)).toBe(429);
      expect(sendMail).toHaveBeenCalledTimes(100);
      vi.setSystemTime(start + 24 * 60 * 60_000);
      expect(await send(101)).toBe(200);
    });
  });
});

describe("GET /api/inquiry", () => {
  it("is not allowed", async () => {
    const response = GET();
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });
});

describe("GET /api/inquiry-health", () => {
  it("confirms that the mail server accepts the login, without sending or repeating it", async () => {
    const check = await freshHealthCheck();
    const response = await check();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    await check();
    expect(verify).toHaveBeenCalledTimes(1);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("signs in once for everybody who asks at the same time", async () => {
    const check = await freshHealthCheck();
    const answers = await Promise.all(Array.from({ length: 50 }, () => check()));
    expect(answers.every((answer) => answer.status === 200)).toBe(true);
    expect(verify).toHaveBeenCalledTimes(1);
  });

  it("answers 503 without details when the login fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    verify.mockRejectedValueOnce(new Error("535 Username and Password not accepted"));
    const failed = await (await freshHealthCheck())();
    expect(failed.status).toBe(503);
    expect(await failed.json()).toEqual({ ok: false });
  });

  it.each(NO_APP_PASSWORD)("says that the email is not set up yet, without contacting a mail server (%j)", async (password) => {
    process.env.GMAIL_APP_PASSWORD = password;
    const response = await (await freshHealthCheck())();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, message: expect.stringContaining("not set up yet") });
    expect(createTransport).not.toHaveBeenCalled();
  });

  it("accepts any password for another mail server", async () => {
    vi.stubEnv("SMTP_HOST", "mail.example.com");
    process.env.GMAIL_APP_PASSWORD = "any-other";
    expect((await (await freshHealthCheck())()).status).toBe(200);
  });
});
