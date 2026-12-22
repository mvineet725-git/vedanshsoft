import { afterEach, describe, expect, it, vi } from "vitest";
import { campaignText, submitEnquiry } from "./submitEnquiry";
import { PRIVACY_POLICY_DATE } from "./constants";
import { EnquirySource } from "../types/enquiry";
import type { EnquiryFormValues } from "./validation";

const values: EnquiryFormValues = {
  fullName: "Test Person",
  mobileNumber: "9876543210",
  email: "",
  organizationName: "Green Park Residency",
  organizationType: "",
  city: "",
  productInterestedIn: "1",
  preferredContactMethod: "0",
  message: "",
  consentAccepted: true,
  websiteUrl: "",
};
const KEY = "3f0f6f9e-6d1c-4c54-9a43-0d7f4d8b8b11";
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** Answers the API and the /api/inquiry function separately, and lists the addresses called. */
function mockServers(apiAnswer: () => Response) {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(String(init.body)) });
    return url === "/api/inquiry" ? json(200, { ok: true }) : apiAnswer();
  }));
  return calls;
}
const submit = (apiEnabled: boolean) =>
  submitEnquiry(values, EnquirySource.ContactPage, { campaign: "c".repeat(300), source: "google" }, KEY, apiEnabled);

afterEach(() => vi.unstubAllGlobals());

describe("submitting an inquiry", () => {
  it("only emails it while the API is switched off", async () => {
    const calls = mockServers(() => json(500, {}));
    expect(await submit(false)).toEqual({ received: true, status: 200 });
    expect(calls.map((c) => c.url)).toEqual(["/api/inquiry"]);
  });

  it("saves it through the API and does not email a second copy", async () => {
    const calls = mockServers(() => json(200, { enquiryReferenceNumber: "VSS-20261222-ABCDEFGHJ" }));
    expect(await submit(true)).toEqual({ received: true, reference: "VSS-20261222-ABCDEFGHJ" });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toMatch(/\/api\/enquiries$/);
    expect(calls[0].body).toEqual({
      fullName: "Test Person",
      mobileNumber: "9876543210",
      organizationName: "Green Park Residency",
      productInterestedIn: 1,
      preferredContactMethod: 0,
      consentAccepted: true,
      privacyPolicyVersion: PRIVACY_POLICY_DATE,
      enquirySource: EnquirySource.ContactPage,
      utmCampaign: "c".repeat(100),
      utmSource: "google",
      submissionKey: KEY,
    });
  });

  it.each([
    ["fails", () => json(500, {})],
    ["is unreachable", () => { throw new TypeError("Failed to fetch"); }],
    ["answers with a web page", () => new Response("<html></html>", { headers: { "Content-Type": "text/html" } })],
  ])("emails it instead when the API %s", async (_name, answer) => {
    const calls = mockServers(answer);
    expect(await submit(true)).toEqual({ received: true, status: 200, apiFailed: true });
    expect(calls.at(-1)?.url).toBe("/api/inquiry");
  });

  it("describes the campaign in one line", () => {
    expect(campaignText({ campaign: "spring", source: "google", medium: "cpc" })).toBe("spring, source: google, medium: cpc");
    expect(campaignText({ campaign: null, source: null })).toBeUndefined();
  });
});
