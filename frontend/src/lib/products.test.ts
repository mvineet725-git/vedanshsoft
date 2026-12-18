import { describe, expect, it } from "vitest";
import { EDUCATION, PRICE_INCLUDES, PRODUCTS, SOCIETY, demoCtaLabel, productForInterest, productFromParam } from "./products";
import { whatsappLink } from "./constants";
import { ProductInterest } from "../types/enquiry";

describe("product branding", () => {
  it("keeps the approved names, categories and URLs", () => {
    expect([SOCIETY.name, SOCIETY.category, SOCIETY.path]).toEqual(["SocietySphere", "Society Management System", "/societysphere"]);
    expect([EDUCATION.name, EDUCATION.category, EDUCATION.path]).toEqual(["EducationSphere", "Education Management System", "/educationsphere"]);
  });

  it("publishes no prices, only what every quote includes", () => {
    expect(PRICE_INCLUDES).toBe("Setup and training included");
    expect(Object.values(PRODUCTS).some((p) => "startingPrice" in p)).toBe(false);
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
