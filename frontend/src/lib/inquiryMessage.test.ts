import { describe, expect, it } from "vitest";
import { enquiryMessage, productAnalyticsKey } from "./inquiryMessage";
import { EnquirySource, ProductInterest } from "../types/enquiry";
import type { EnquiryFormValues } from "./validation";

const values: EnquiryFormValues = {
  fullName: " Test Person ",
  mobileNumber: "9876543210",
  email: "test.person@example.com",
  organizationName: "Green Park Residency",
  organizationType: "Cooperative Housing Society",
  city: "Nagpur",
  productInterestedIn: "0",
  preferredContactMethod: "2",
  message: "Need maintenance billing.",
  consentAccepted: true,
  websiteUrl: "",
};

describe("WhatsApp inquiry message", () => {
  it("lists every filled field for a SocietySphere demo request", () => {
    const text = enquiryMessage(values, EnquirySource.ContactPage, "new-year-offer");
    expect(text.split("\n")).toEqual([
      "Hello Vedansh Software Services, I would like a free demo of SocietySphere.",
      "",
      "Product: SocietySphere",
      "Category: Society Management System",
      "Organization: Green Park Residency",
      "Type: Cooperative Housing Society",
      "City: Nagpur",
      "Name: Test Person",
      "Mobile: 9876543210",
      "Email: test.person@example.com",
      "Preferred contact: WhatsApp",
      "Requirements: Need maintenance billing.",
      "Campaign: new-year-offer",
      "",
      "(Sent from the Contact Page form on www.vedanshsoft.com)",
    ]);
  });

  it("leaves out empty optional fields", () => {
    const text = enquiryMessage(
      { ...values, email: "", organizationName: "", organizationType: "", city: "", message: "", preferredContactMethod: "" },
      EnquirySource.HomePage
    );
    expect(text).not.toMatch(/Email:|Organization:|Type:|City:|Requirements:|Preferred contact:|Campaign:/);
    expect(text).toContain("(Sent from the Home Page form on www.vedanshsoft.com)");
  });

  it("uses the right opening for EducationSphere, custom software and other inquiries", () => {
    expect(enquiryMessage({ ...values, productInterestedIn: "1" }, EnquirySource.Website)).toMatch(
      /^Hello Vedansh Software Services, I would like a free demo of EducationSphere\.\n\nProduct: EducationSphere\nCategory: Education Management System/
    );
    const custom = enquiryMessage({ ...values, productInterestedIn: "2" }, EnquirySource.Website);
    expect(custom).toMatch(/^Hello Vedansh Software Services, I would like to discuss custom software development\./);
    expect(custom).toContain("Product: Custom Software Development");
    expect(custom).not.toContain("Category:");
    expect(enquiryMessage({ ...values, productInterestedIn: "3" }, EnquirySource.Website)).toMatch(
      /^Hello Vedansh Software Services, I have an inquiry\.\n\nProduct: Other Inquiry/
    );
  });
});

describe("analytics product key", () => {
  it("maps each product interest to a fixed key", () => {
    expect(productAnalyticsKey(ProductInterest.SocietyManagementSoftware)).toBe("society");
    expect(productAnalyticsKey(ProductInterest.EducationManagementSoftware)).toBe("education");
    expect(productAnalyticsKey(ProductInterest.CustomSoftwareDevelopment)).toBe("custom");
    expect(productAnalyticsKey(ProductInterest.OtherEnquiry)).toBe("other");
  });
});
