import type { IconName } from "../components/Icon";

export interface ProblemEntry {
  icon: IconName;
  problem: string;
  howWeHelp: string;
}

export const SOCIETY_PROBLEMS: ProblemEntry[] = [
  {
    icon: "layers",
    problem: "Records scattered across registers and spreadsheets",
    howWeHelp: "Keep resident, flat, and ownership records in one searchable system instead of multiple files.",
  },
  {
    icon: "wallet",
    problem: "Difficulty tracking maintenance payments",
    howWeHelp: "Generate maintenance bills and track payment status so dues are easy to see at a glance.",
  },
  {
    icon: "clock",
    problem: "Delayed complaint follow-ups",
    howWeHelp: "Let residents log complaints and let committees track them from open to resolved.",
  },
  {
    icon: "clipboard",
    problem: "Repeated manual administrative work",
    howWeHelp: "Reduce repetitive data entry by keeping records structured and reusable across tasks.",
  },
  {
    icon: "search",
    problem: "Difficulty finding historical records",
    howWeHelp: "Search past records, notices, and complaints instead of digging through old files.",
  },
  {
    icon: "message",
    problem: "Communication gaps among residents and committee members",
    howWeHelp: "Share notices and announcements digitally so information reaches everyone at once.",
  },
];

export const EDUCATION_PROBLEMS: ProblemEntry[] = [
  {
    icon: "users",
    problem: "Maintaining student records manually",
    howWeHelp: "Keep organized, searchable student profiles instead of scattered registers.",
  },
  {
    icon: "wallet",
    problem: "Tracking fees and outstanding balances",
    howWeHelp: "Record fee structures and collections so dues are visible without manual reconciliation.",
  },
  {
    icon: "calendar",
    problem: "Organizing attendance records",
    howWeHelp: "Maintain structured attendance records across classes, courses, or batches.",
  },
  {
    icon: "layers",
    problem: "Managing classes, batches, and staff information",
    howWeHelp: "Organize batches, courses, and staff records in a structured, reusable system.",
  },
  {
    icon: "chart",
    problem: "Preparing administrative reports",
    howWeHelp: "Access summarized reports and dashboards instead of compiling data by hand.",
  },
  {
    icon: "clipboard",
    problem: "Handling repetitive office tasks",
    howWeHelp: "Reduce manual re-entry of the same information across admissions, fees, and records.",
  },
];
