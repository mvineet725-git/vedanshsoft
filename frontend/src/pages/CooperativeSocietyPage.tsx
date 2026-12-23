import IndustryLandingTemplate, { type IndustryLandingContent } from "../components/IndustryLandingTemplate";
import { EnquirySource, ProductInterest } from "../types/enquiry";

const content: IndustryLandingContent = {
  pageKey: "cooperative_housing_society",
  analyticsProduct: "society",
  path: "/solutions/cooperative-housing-society-software",
  eyebrow: "SocietySphere for Cooperative Housing Societies",
  headline: "Built for How Cooperative Societies Actually Operate",
  intro:
    "Cooperative housing societies in India operate under a different governance model than a typical apartment complex — elected committees, defined terms, AGMs, and statutory audits. SocietySphere is built to support that structure, not a generic \"residential building\" model.",
  distinctPoints: [
    {
      title: "Committee Terms and Resolutions",
      description:
        "Cooperative societies have elected committees with defined terms. SocietySphere keeps a record of each committee's term (when it began, when it ended, and why), lets you run polls and record resolution votes with one vote per flat, and updates role-based access as the committee changes, without losing the society's history.",
    },
    {
      title: "AGM and Audit Preparation",
      description:
        "Cooperative societies have statutory requirements around annual general meetings and audits. Structured income, expense, and maintenance records make it easier to prepare the financial summaries these require, and AGM minutes, attendance, and an audit log of changes are kept alongside them.",
    },
    {
      title: "Member vs. Tenant Distinctions",
      description:
        "Cooperative societies often need to distinguish between member-owners and tenants for voting rights, notices, and certain financial matters — a distinction that generic apartment software doesn't always support cleanly.",
    },
    {
      title: "Clear Financial Reports for the Committee",
      description:
        "Members of a cooperative society have a right to transparency in society finances. The committee gets Income & Expenditure, Receipts & Payments, and defaulters reports, ready to export and share with members or present at the AGM, and every member can see their own bills, payments, and receipts.",
    },
  ],
  enquiryProduct: ProductInterest.SocietyManagementSoftware,
  enquirySource: EnquirySource.SocietyPage,
};

export default function CooperativeSocietyPage() {
  return <IndustryLandingTemplate content={content} />;
}
