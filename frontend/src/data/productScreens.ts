import type { ProductKey } from "../lib/products";

/**
 * Real product screens for the product pages (roadmap R-07).
 *
 * Taken on 18 Dec 2026 from the real software running on fictional demo data: SocietySphere
 * from the owner's English product demo recording (sidebar cropped off, as the app still shows
 * its internal working name there), EducationSphere from the app itself, signed in as the demo
 * school's admin. Screens that list phone numbers or email addresses were left out.
 * Images live in public/screens/<product>/: <file>.webp (1440px) and <file>-thumb.webp (720px).
 */
export interface ProductScreen {
  file: string;
  title: string;
  caption: string;
}

export interface ProductVideo {
  label: string;
  /** BCP 47 language of the label and the video. */
  lang: "en" | "hi";
  url: string;
}

export interface ProductScreensContent {
  /** Pixel size of the -thumb images, so the browser reserves their space (no layout shift). */
  thumbSize: { width: number; height: number };
  demoData: string;
  screens: ProductScreen[];
  /** Walkthrough videos on the product's YouTube channel; opened there, not embedded. */
  videos: ProductVideo[];
}

export const PRODUCT_SCREENS: Record<ProductKey, ProductScreensContent> = {
  society: {
    thumbSize: { width: 720, height: 470 },
    demoData: "Green Valley Residency, a fictional demo society",
    screens: [
      {
        file: "dashboard",
        title: "Treasurer Dashboard",
        caption: "Outstanding and overdue dues, the collection rate, open complaints, and notices at a glance.",
      },
      {
        file: "expenses",
        title: "Expenses with Approval",
        caption: "Every expense with its vendor, approval, and payment status.",
      },
      {
        file: "complaints",
        title: "Complaints",
        caption: "Open, breaching, and resolved complaints with priority, status, and the person assigned.",
      },
      {
        file: "gate",
        title: "Security Guard's Gate View",
        caption: "Visitors awaiting approval, expected today, and currently inside.",
      },
      {
        file: "reports",
        title: "Income & Expenditure Report",
        caption: "Income against expenditure for the financial year, ready to export or print.",
      },
      {
        file: "resident",
        title: "Resident Home",
        caption: "A resident's dues, complaints, visitors, bookings, and upcoming meetings.",
      },
    ],
    videos: [
      { label: "Watch the 5-Minute Demo", lang: "en", url: "https://www.youtube.com/watch?v=wK27Cj-LwWo" },
      { label: "5 मिनट का डेमो हिंदी में", lang: "hi", url: "https://www.youtube.com/watch?v=vFKtmrU6zLg" },
      { label: "Full 20-Minute Demo", lang: "en", url: "https://www.youtube.com/watch?v=UD2mrenZAKE" },
      { label: "पूरा डेमो (हिंदी)", lang: "hi", url: "https://www.youtube.com/watch?v=DEIa9Du-WS4" },
    ],
  },
  education: {
    thumbSize: { width: 720, height: 450 },
    demoData: "Riverdale Public School, a fictional demo school",
    screens: [
      {
        file: "dashboard",
        title: "Admin Dashboard",
        caption: "Students, teachers, batches, enrollments, pending fees, and low-attendance students at a glance.",
      },
      {
        file: "sections",
        title: "Sections and Batches",
        caption: "Each batch with its teacher, fill rate, mode (offline, online, or hybrid), and start date.",
      },
      {
        file: "fees",
        title: "Fee Overview",
        caption: "Billed, collected, outstanding, and overdue fees, discounts given, and how families pay.",
      },
      {
        file: "student-fees",
        title: "Student Fee Ledgers",
        caption: "What each student owes for each batch, what is paid, and what is overdue.",
      },
      {
        file: "exams",
        title: "Examinations",
        caption: "Unit tests, mock tests, and term exams with marking progress and result publishing.",
      },
      {
        file: "health",
        title: "Institution Health",
        caption: "Attendance, fee, and academic warning signs in one place.",
      },
    ],
    videos: [],
  },
};
