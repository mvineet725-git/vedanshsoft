import { describe, expect, it } from "vitest";
import { formatFollowUp, isOverdue, todayInIndia } from "./followUp";
import { EnquiryStatus } from "../types/enquiry";

const lead = (nextFollowUpDate: string | undefined, status: EnquiryStatus = EnquiryStatus.Contacted) => ({ nextFollowUpDate, status });
const noon = new Date("2026-12-22T06:30:00Z");

describe("follow-up dates", () => {
  it("uses the date in India, not UTC", () => {
    expect(todayInIndia(new Date("2026-12-22T18:29:59Z"))).toBe("2026-12-22");
    expect(todayInIndia(new Date("2026-12-22T18:30:00Z"))).toBe("2026-12-23");
  });

  it("marks only past dates of open leads as overdue", () => {
    expect(isOverdue(lead("2026-12-21T00:00:00Z"), noon)).toBe(true);
    expect(isOverdue(lead("2026-12-22T00:00:00Z"), noon)).toBe(false);
    expect(isOverdue(lead("2026-12-21T00:00:00Z", EnquiryStatus.Closed), noon)).toBe(false);
    expect(isOverdue(lead("2026-12-21T00:00:00Z", EnquiryStatus.Converted), noon)).toBe(false);
    expect(isOverdue(lead(undefined), noon)).toBe(false);
  });

  it("shows the date that was picked in every time zone", () => {
    expect(formatFollowUp("2026-12-22T00:00:00Z")).toBe("22/12/2026");
  });
});
