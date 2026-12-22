// @ts-check
// The position in each list is the number stored in the database, so never reorder or remove one.
// Same values as src/types/enquiry.ts and src/lib/products.ts.

export const PRODUCTS = [
  { key: "SocietyManagementSoftware", name: "SocietySphere", fullName: "SocietySphere (Society Management System)", branded: true },
  { key: "EducationManagementSoftware", name: "EducationSphere", fullName: "EducationSphere (Education Management System)", branded: true },
  { key: "CustomSoftwareDevelopment", name: "Custom Software Development", fullName: "Custom Software Development", branded: false },
  { key: "OtherEnquiry", name: "General Inquiry", fullName: "General Inquiry", branded: false },
];
export const CONTACT_METHODS = ["Phone", "Email", "WhatsApp"];
export const STATUSES = [
  "New",
  "Contacted",
  "DemoScheduled",
  "FollowUpRequired",
  "Converted",
  "Closed",
  "Qualified",
  "Proposal",
  "DemoCompleted",
];
export const CLOSED_REASONS = ["NotInterested", "Price", "Timing", "ChoseAnotherProduct", "NoResponse", "Other"];
export const SOURCES = ["Website", "ContactPage", "SocietyPage", "EducationPage", "HomePage", "Other"];

export const STATUS_NEW = STATUSES.indexOf("New");
export const STATUS_CONVERTED = STATUSES.indexOf("Converted");
export const STATUS_CLOSED = STATUSES.indexOf("Closed");

export const ROLES = /** @type {const} */ (["Admin", "Staff"]);
