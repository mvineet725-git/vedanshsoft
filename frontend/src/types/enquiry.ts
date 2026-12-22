export const ProductInterest = {
  SocietyManagementSoftware: 0,
  EducationManagementSoftware: 1,
  CustomSoftwareDevelopment: 2,
  OtherEnquiry: 3,
} as const;
export type ProductInterest = (typeof ProductInterest)[keyof typeof ProductInterest];

// Display labels only. The numeric values and enum member names above are what
// the API and database store, and must not change for branding.
export const PRODUCT_INTEREST_LABELS: Record<ProductInterest, string> = {
  0: "SocietySphere (Society Management System)",
  1: "EducationSphere (Education Management System)",
  2: "Custom Software Development",
  3: "Other Inquiry",
};

// Dashboard summary endpoints serialize dictionary keys as the C# enum member
// name (e.g. "SocietyManagementSoftware"), not the numeric value.
export const PRODUCT_INTEREST_LABELS_BY_NAME: Record<string, string> = {
  SocietyManagementSoftware: "SocietySphere (Society Management System)",
  EducationManagementSoftware: "EducationSphere (Education Management System)",
  CustomSoftwareDevelopment: "Custom Software Development",
  OtherEnquiry: "Other Inquiry",
};

export const PreferredContactMethod = {
  Phone: 0,
  Email: 1,
  WhatsApp: 2,
} as const;
export type PreferredContactMethod = (typeof PreferredContactMethod)[keyof typeof PreferredContactMethod];

export const CONTACT_METHOD_LABELS: Record<PreferredContactMethod, string> = {
  0: "Phone Call",
  1: "Email",
  2: "WhatsApp",
};

export const EnquiryStatus = {
  New: 0,
  Contacted: 1,
  DemoScheduled: 2,
  FollowUpRequired: 3,
  Converted: 4,
  Closed: 5,
  Qualified: 6,
  Proposal: 7,
  DemoCompleted: 8,
} as const;
export type EnquiryStatus = (typeof EnquiryStatus)[keyof typeof EnquiryStatus];

export const ENQUIRY_STATUS_LABELS: Record<EnquiryStatus, string> = {
  0: "New",
  1: "Contacted",
  2: "Demo Scheduled",
  3: "Follow-up Required",
  4: "Converted",
  5: "Closed",
  6: "Qualified",
  7: "Proposal/Quotation",
  8: "Demo Completed",
};

export const ENQUIRY_STATUS_LABELS_BY_NAME: Record<string, string> = {
  New: "New",
  Contacted: "Contacted",
  DemoScheduled: "Demo Scheduled",
  FollowUpRequired: "Follow-up Required",
  Converted: "Converted",
  Closed: "Closed",
  Qualified: "Qualified",
  Proposal: "Proposal/Quotation",
  DemoCompleted: "Demo Completed",
};

export const ENQUIRY_STATUS_BADGE_CLASS: Record<EnquiryStatus, string> = {
  0: "badge-new",
  1: "badge-contacted",
  2: "badge-demo",
  3: "badge-followup",
  4: "badge-converted",
  5: "badge-closed",
  6: "badge-qualified",
  7: "badge-proposal",
  8: "badge-demo",
};

/** Why a lead was closed (stored with the Closed status). Values match the API. */
export const ClosedReason = {
  NotInterested: 0,
  Price: 1,
  Timing: 2,
  ChoseAnotherProduct: 3,
  NoResponse: 4,
  Other: 5,
} as const;

export type ClosedReason = (typeof ClosedReason)[keyof typeof ClosedReason];

export const CLOSED_REASON_LABELS: Record<ClosedReason, string> = {
  0: "Not interested",
  1: "Price",
  2: "Timing",
  3: "Chose another product",
  4: "No response",
  5: "Other",
};

export const EnquirySource = {
  Website: 0,
  ContactPage: 1,
  SocietyPage: 2,
  EducationPage: 3,
  HomePage: 4,
  Other: 5,
} as const;
export type EnquirySource = (typeof EnquirySource)[keyof typeof EnquirySource];

export const ENQUIRY_SOURCE_LABELS: Record<EnquirySource, string> = {
  0: "Website",
  1: "Contact Page",
  2: "SocietySphere Page",
  3: "EducationSphere Page",
  4: "Home Page",
  5: "Other",
};

export const ENQUIRY_SOURCE_LABELS_BY_NAME: Record<string, string> = {
  Website: "Website",
  ContactPage: "Contact Page",
  SocietyPage: "SocietySphere Page",
  EducationPage: "EducationSphere Page",
  HomePage: "Home Page",
  Other: "Other",
};

export interface CreateEnquiryRequest {
  fullName: string;
  mobileNumber: string;
  email?: string;
  organizationName?: string;
  organizationType?: string;
  city?: string;
  productInterestedIn: ProductInterest;
  preferredContactMethod?: PreferredContactMethod;
  message?: string;
  consentAccepted: boolean;
  privacyPolicyVersion?: string;
  enquirySource: EnquirySource;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  submissionKey?: string;
  websiteUrl?: string;
}

export interface EnquiryConfirmationResponse {
  enquiryReferenceNumber: string;
  submittedAt: string;
  fullName: string;
  productInterestedIn: ProductInterest;
}

export interface EnquiryListItem {
  enquiryId: number;
  enquiryReferenceNumber: string;
  fullName: string;
  mobileNumber: string;
  email?: string;
  organizationName?: string;
  city?: string;
  productInterestedIn: ProductInterest;
  enquirySource: EnquirySource;
  status: EnquiryStatus;
  nextFollowUpDate?: string;
  createdAt: string;
}

export interface EnquiryNote {
  enquiryNoteId: number;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface EnquiryDetail extends EnquiryListItem {
  organizationType?: string;
  preferredContactMethod?: PreferredContactMethod;
  message?: string;
  assignedTo?: string;
  closedReason?: ClosedReason | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  updatedAt: string;
  anonymisedAt?: string | null;
  /** Sent back with a change, so it is refused if someone else changed the inquiry meanwhile. */
  version: number;
  notes: EnquiryNote[];
  statusHistory: EnquiryStatusChange[];
}

export interface EnquiryStatusChange {
  fromStatus: EnquiryStatus;
  toStatus: EnquiryStatus;
  closedReason?: ClosedReason | null;
  changedBy: string;
  changedAt: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardSummary {
  totalEnquiries: number;
  newEnquiries: number;
  followUpsDueToday: number;
  overdueFollowUps: number;
  enquiriesByProduct: Record<string, number>;
  enquiriesByStatus: Record<string, number>;
  enquiriesBySource: Record<string, number>;
  recentEnquiries: EnquiryListItem[];
}
