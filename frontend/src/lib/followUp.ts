import { EnquiryStatus } from "../types/enquiry";

// Follow-up dates are calendar dates in India, sent by the API as midnight UTC. Same rule as
// dashboardSummary in server/enquiries.js.

/** Today's date in India as YYYY-MM-DD. */
export function todayInIndia(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

/** The follow-up date has passed (today is not overdue) and the lead is still open. */
export function isOverdue(lead: { nextFollowUpDate?: string | null; status: EnquiryStatus }, now = new Date()): boolean {
  return (
    !!lead.nextFollowUpDate &&
    lead.nextFollowUpDate.slice(0, 10) < todayInIndia(now) &&
    lead.status !== EnquiryStatus.Converted &&
    lead.status !== EnquiryStatus.Closed
  );
}

export function formatFollowUp(date: string): string {
  return new Date(date).toLocaleDateString("en-IN", { timeZone: "UTC" });
}
