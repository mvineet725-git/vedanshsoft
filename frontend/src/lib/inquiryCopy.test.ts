import { afterEach, describe, expect, it, vi } from "vitest";
import { sendInquiryCopy } from "./inquiryCopy";
import { EnquirySource } from "../types/enquiry";
import type { EnquiryFormValues } from "./validation";

const values: EnquiryFormValues = {
  fullName: "Test Person",
  mobileNumber: "9876543210",
  email: "",
  organizationName: "Green Park Residency",
  organizationType: "",
  city: "Nagpur",
  productInterestedIn: "1",
  preferredContactMethod: "",
  message: "",
  consentAccepted: true,
  websiteUrl: "",
};

function mockFetch(response: Response | Error) {
  const fetchMock = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => vi.unstubAllGlobals());

describe("emailed inquiry copy", () => {
  it("posts the inquiry as JSON to /api/inquiry", async () => {
    const fetchMock = mockFetch(json(200, { ok: true }));
    await sendInquiryCopy(values, EnquirySource.ContactPage, "spring");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/inquiry");
    expect(init.method).toBe("POST");
    expect(init.keepalive).toBe(true);
    expect(JSON.parse(String(init.body))).toMatchObject({
      productInterestedIn: 1,
      fullName: "Test Person",
      mobileNumber: "9876543210",
      email: "",
      preferredContactMethod: null,
      consentAccepted: true,
      campaign: "spring",
    });
  });

  it("shortens long campaign text instead of losing the inquiry", async () => {
    const fetchMock = mockFetch(json(200, { ok: true }));
    await sendInquiryCopy(values, EnquirySource.ContactPage, "c".repeat(500));
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body)).campaign).toBe("c".repeat(200));
  });

  it("counts as received only when the function answers { ok: true }", async () => {
    mockFetch(json(200, { ok: true }));
    expect(await sendInquiryCopy(values, EnquirySource.Website)).toEqual({ received: true, status: 200 });
  });

  it("is not received when the function is not configured", async () => {
    mockFetch(json(503, { ok: false, error: "not_configured" }));
    expect(await sendInquiryCopy(values, EnquirySource.Website)).toEqual({ received: false, status: 503 });
  });

  it("is not received when a 200 response is a web page, not the function", async () => {
    mockFetch(new Response("<!doctype html><title>x</title>", { status: 200, headers: { "Content-Type": "text/html" } }));
    expect(await sendInquiryCopy(values, EnquirySource.Website)).toEqual({ received: false, status: 200 });
  });

  it("never throws on a network error", async () => {
    mockFetch(new TypeError("Failed to fetch"));
    expect(await sendInquiryCopy(values, EnquirySource.Website)).toEqual({ received: false });
  });
});
