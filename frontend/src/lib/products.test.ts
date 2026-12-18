import { describe, expect, it } from "vitest";
import { EDUCATION, PRICE_INCLUDES, PRODUCTS, SOCIETY, demoCtaLabel, formatInr, productForInterest, productFromParam, startingPriceLabel } from "./products";
import { whatsappLink } from "./constants";
import { ProductInterest } from "../types/enquiry";

describe("product branding", () => {
  it("keeps the approved names, categories and URLs", () => {
    expect([SOCIETY.name, SOCIETY.category, SOCIETY.path]).toEqual(["SocietySphere", "Society Management System", "/societysphere"]);
    expect([EDUCATION.name, EDUCATION.category, EDUCATION.path]).toEqual(["EducationSphere", "Education Management System", "/educationsphere"]);
  });

  it("shows the owner-approved starting prices", () => {
    expect(startingPriceLabel(SOCIETY)).toBe("From ₹10,000 per society per year");
    expect(startingPriceLabel(EDUCATION)).toBe("From ₹15,000 per institute per year");
    expect(formatInr(150000)).toBe("₹1,50,000");
    expect(PRICE_INCLUDES).toBe("Setup and training included");
  });

  it("uses a/an correctly in demo buttons", () => {
    expect(demoCtaLabel(SOCIETY)).toBe("Request a SocietySphere Demo");
    expect(demoCtaLabel(EDUCATION)).toBe("Request an EducationSphere Demo");
  });

  it("maps stored product numbers to products", () => {
    expect(productForInterest(ProductInterest.SocietyManagementSoftware)).toBe(PRODUCTS.society);
    expect(productForInterest(ProductInterest.EducationManagementSoftware)).toBe(PRODUCTS.education);
    expect(productForInterest(ProductInterest.CustomSoftwareDevelopment)).toBeUndefined();
  });

  it.each([
    ["society", "society"],
    ["SocietySphere", "society"],
    [" education ", "education"],
    ["educationsphere", "education"],
  ])("reads ?product=%s", (param, key) => {
    expect(productFromParam(param)?.key).toBe(key);
  });

  it.each([null, undefined, "", "custom", "school"])("ignores ?product=%s", (param) => {
    expect(productFromParam(param)).toBeUndefined();
  });
});

describe("WhatsApp link", () => {
  it("targets the company number and encodes the message", () => {
    const url = new URL(whatsappLink("Hello & welcome\nLine 2 #1"));
    expect(url.origin + url.pathname).toBe("https://wa.me/919172476575");
    expect(url.searchParams.get("text")).toBe("Hello & welcome\nLine 2 #1");
  });
});
