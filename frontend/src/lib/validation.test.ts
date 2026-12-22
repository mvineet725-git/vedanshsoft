import { describe, expect, it } from "vitest";
import { cleanMobile, enquiryFormSchema } from "./validation";

const valid = {
  fullName: "Test Person",
  mobileNumber: "9876543210",
  email: "test.person@example.com",
  organizationName: "",
  organizationType: "",
  city: "",
  productInterestedIn: "0",
  preferredContactMethod: "",
  message: "",
  consentAccepted: true,
  websiteUrl: "",
};

const errorFields = (values: object) => {
  const result = enquiryFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
};

describe("inquiry form validation", () => {
  it("accepts a complete inquiry", () => {
    expect(errorFields(valid)).toEqual([]);
  });

  it.each(["9876543210", "+919876543210", "91 9876543210", "+91-9876543210", "+14155550123"])(
    "accepts the mobile number %s",
    (mobileNumber) => expect(errorFields({ ...valid, mobileNumber })).toEqual([])
  );

  it.each([
    ["98765 43210", "9876543210"],
    ["+91 98765 43210", "+919876543210"],
    ["98765-43210", "9876543210"],
    ["09876543210", "9876543210"],
    ["(+91) 98765.43210", "+919876543210"],
    ["\u202a+91 98765 43210\u202c", "+919876543210"],
    ["+1 (415) 555-0123", "+14155550123"],
  ])("accepts %s and keeps it as %s", (mobileNumber, cleaned) => {
    expect(errorFields({ ...valid, mobileNumber })).toEqual([]);
    expect(enquiryFormSchema.parse({ ...valid, mobileNumber }).mobileNumber).toBe(cleaned);
    expect(cleanMobile(mobileNumber)).toBe(cleaned);
  });

  it.each(["12345", "5876543210", "98765432101", "009876543210", "98765 4321", "- -", "abcdefghij", ""])("rejects the mobile number %s", (mobileNumber) => {
    expect(errorFields({ ...valid, mobileNumber })).toContain("mobileNumber");
  });

  it("makes email optional but checks it when given", () => {
    expect(errorFields({ ...valid, email: "" })).toEqual([]);
    expect(errorFields({ ...valid, email: "not-an-email" })).toContain("email");
  });

  it("requires a name of at least two characters", () => {
    expect(errorFields({ ...valid, fullName: " A " })).toContain("fullName");
  });

  it("requires consent", () => {
    expect(errorFields({ ...valid, consentAccepted: false })).toContain("consentAccepted");
  });

  it("rejects a filled honeypot field", () => {
    expect(errorFields({ ...valid, websiteUrl: "http://spam.example" })).toContain("websiteUrl");
  });

  it("limits the message to 2000 characters", () => {
    expect(errorFields({ ...valid, message: "x".repeat(2001) })).toContain("message");
  });
});
