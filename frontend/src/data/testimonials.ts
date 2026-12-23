import type { ProductKey } from "../lib/products";

export interface Testimonial {
  customerName: string;
  organizationName: string;
  organizationType: string;
  city: string;
  quote: string;
  approved: boolean;
}

/**
 * Real, approved customer testimonials go here once provided and approved by
 * the customer. Empty until then — components check this array and fall back
 * to the "What Organizations Can Explore" feature-walkthrough section when empty.
 */
export const APPROVED_TESTIMONIALS: Testimonial[] = [];

/** A real product screen with demo data; see data/productScreens.ts for where they come from. */
export interface ScenarioScreen {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface ExploreScenario {
  product: ProductKey;
  screen: ScenarioScreen;
  title: string;
  description: string;
  demoLink: string;
}

export const EXPLORE_SCENARIOS: ExploreScenario[] = [
  {
    product: "society",
    screen: {
      src: "/screens/societysphere/dashboard-thumb.webp",
      width: 720,
      height: 470,
      alt: "Treasurer Dashboard screen in SocietySphere, with demo data",
    },
    title: "See How a Society Tracks Maintenance Collection",
    description:
      "Explore a fictional society's dashboard showing flats, resident records, and maintenance payment status at a glance.",
    demoLink: "/demo/society",
  },
  {
    product: "society",
    screen: {
      src: "/screens/societysphere/complaints-thumb.webp",
      width: 720,
      height: 470,
      alt: "Complaints screen in SocietySphere, with demo data",
    },
    title: "See How Complaints Get Tracked to Resolution",
    description:
      "Walk through a sample complaints log showing how a committee can track status from open to resolved.",
    demoLink: "/demo/society?tab=complaints",
  },
  {
    product: "education",
    screen: {
      src: "/screens/educationsphere/sections-thumb.webp",
      width: 720,
      height: 450,
      alt: "Sections and Batches screen in EducationSphere, with demo data",
    },
    title: "See How a Coaching Institute Manages Batches",
    description:
      "Explore fictional batch, attendance, and fee records for a sample coaching institute.",
    demoLink: "/demo/education?tab=batches",
  },
  {
    product: "education",
    screen: {
      src: "/screens/educationsphere/exams-thumb.webp",
      width: 720,
      height: 450,
      alt: "Examinations screen in EducationSphere, with demo data",
    },
    title: "See How Exam Results Get Recorded",
    description:
      "Walk through sample student exam records to see how academic tracking could work for your institution.",
    demoLink: "/demo/education?tab=results",
  },
];
