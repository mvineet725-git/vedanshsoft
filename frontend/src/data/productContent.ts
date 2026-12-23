import type { IconName } from "../components/Icon";
import type { FaqItem } from "../components/FaqAccordion";
import type { ProductKey } from "../lib/products";

/**
 * Product-page content for SocietySphere and EducationSphere.
 *
 * Every benefit and FAQ answer here restates something the site already
 * says elsewhere (feature explorers, problems-we-solve, implementation
 * process, general FAQs). Do not add capabilities, customer counts,
 * testimonials, prices or performance figures that are not confirmed.
 */
export interface ProductContent {
  organizations: string[];
  people: string[];
  benefits: { icon: IconName; title: string; description: string }[];
  faqs: FaqItem[];
}

export const PRODUCT_CONTENT: Record<ProductKey, ProductContent> = {
  society: {
    organizations: [
      "Housing Societies",
      "Cooperative Housing Societies",
      "Apartment Associations",
      "Residential Communities",
    ],
    people: [
      "Society Secretaries",
      "Society Presidents",
      "Treasurers & Cashiers",
      "Society Administrators",
      "Residents & Flat Owners",
    ],
    benefits: [
      {
        icon: "wallet",
        title: "Dues Visible at a Glance",
        description: "Run maintenance bills, collect payments online with receipts, and see defaulters at a glance.",
      },
      {
        icon: "clipboard",
        title: "Complaints Followed to Closure",
        description: "Residents log complaints and the committee tracks them from open to resolved.",
      },
      {
        icon: "message",
        title: "Notices That Reach Everyone",
        description: "Share notices and announcements digitally so information reaches all residents at once.",
      },
      {
        icon: "building",
        title: "Records in One Place",
        description: "Resident, flat, and ownership records in one searchable system instead of registers and files.",
      },
    ],
    faqs: [
      {
        question: "What is SocietySphere?",
        answer:
          "SocietySphere is the society management system from Vedansh Software Services. It helps housing societies manage resident and flat records, maintenance billing and payments, income and expenses, complaints, notices, and committee administration in one place instead of registers and spreadsheets.",
      },
      {
        question: "Who is SocietySphere for?",
        answer:
          "Housing societies, cooperative housing societies, apartment associations, and residential communities — and the people who run them: secretaries, presidents, treasurers and cashiers, society administrators, and residents and flat owners.",
      },
      {
        question: "Can we try SocietySphere before requesting a demo?",
        answer:
          "Yes. The interactive SocietySphere demo uses fictional sample data and needs no registration. When you are ready, request a live demo and our team will schedule a walkthrough for your society.",
      },
      {
        question: "Can our existing records be moved into SocietySphere?",
        answer:
          "Yes. Setup and data migration are part of our implementation process: we help configure the system and move your existing records, then train your committee before go-live.",
      },
      {
        question: "How is SocietySphere priced?",
        answer:
          "Pricing is quoted on your requirements: the size of your society, the modules you need, and any customization. Setup and training are included. Request pricing and our team will send a quote tailored to your society.",
      },
      {
        question: "Can SocietySphere be used on a mobile phone?",
        answer:
          "SocietySphere is designed to be accessible on mobile devices through a responsive interface. Specific mobile app availability can be confirmed with our team based on your plan.",
      },
    ],
  },
  education: {
    organizations: [
      "Coaching Centers",
      "Tuition Classes",
      "Schools",
      "Colleges",
      "Training Institutes",
      "Educational Organizations",
    ],
    people: ["Teachers", "Administrators", "Students", "Parents"],
    benefits: [
      {
        icon: "wallet",
        title: "Fees and Dues Made Visible",
        description: "Fee structures with installments, concessions, and refunds, so every due is visible without manual reconciliation.",
      },
      {
        icon: "users",
        title: "Organized Student Records",
        description: "Searchable student profiles and admissions in one place instead of scattered registers.",
      },
      {
        icon: "calendar",
        title: "Structured Attendance",
        description: "Maintain attendance records across classes, courses, or batches.",
      },
      {
        icon: "chart",
        title: "Clearer Academic Oversight",
        description: "Record examinations and results and access summarized administrative reports.",
      },
    ],
    faqs: [
      {
        question: "What is EducationSphere?",
        answer:
          "EducationSphere is the education management system from Vedansh Software Services. It helps educational institutions manage students, admissions, fees, attendance, classes and batches, teachers and staff, timetables, and examinations and results in one place.",
      },
      {
        question: "Who is EducationSphere for?",
        answer:
          "Coaching centers, tuition classes, schools, colleges, training institutes, and other educational organizations — and the teachers, administrators, students, and parents they work with.",
      },
      {
        question: "Can we try EducationSphere before requesting a demo?",
        answer:
          "Yes. The interactive EducationSphere demo uses fictional sample data and needs no registration. When you are ready, request a live demo and our team will schedule a walkthrough for your institution.",
      },
      {
        question: "Can our existing student records be moved into EducationSphere?",
        answer:
          "Yes. Setup and data migration are part of our implementation process: we help configure the system and move your existing records, then train your team before go-live. Student and teacher lists can also be imported from an Excel or CSV file, with every row checked and previewed before anything is saved.",
      },
      {
        question: "How is EducationSphere priced?",
        answer:
          "Pricing is quoted on your requirements: the size of your institution, the modules you need, and any customization. Setup and training are included. Request pricing and our team will send a quote tailored to your institution.",
      },
      {
        question: "Can EducationSphere be used on a mobile phone?",
        answer:
          "EducationSphere is designed to be accessible on mobile devices through a responsive interface. Specific mobile app availability can be confirmed with our team based on your plan.",
      },
    ],
  },
};
