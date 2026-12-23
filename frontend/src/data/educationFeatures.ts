import type { ExplorerFeature } from "../components/FeatureExplorer";

export const EDUCATION_EXPLORER_FEATURES: ExplorerFeature[] = [
  {
    id: "student-management",
    icon: "users",
    title: "Student Management",
    problem: "Student records scattered across registers and spreadsheets make it hard to get a clear picture.",
    solution: "Maintain organized student records in place of scattered registers and spreadsheets.",
    bullets: ["Student profiles with quick search", "Filters by state, city, and school", "Complete records in one place"],
  },
  {
    id: "admissions",
    icon: "clipboard",
    title: "Admissions",
    problem: "Tracking inquiries through to enrollment manually often leads to lost follow-ups.",
    solution: "Follow every inquiry through follow-ups to admission in one funnel.",
    bullets: ["Inquiry, follow-up, and admission funnel", "Convert an inquiry into an admission", "Fewer missed follow-ups"],
  },
  {
    id: "fees",
    icon: "wallet",
    title: "Fees and Payments",
    problem: "Manual fee tracking makes it difficult to know who has paid and who hasn't.",
    solution: "Set fee structures with installments, give concessions, process refunds, and see every due at a glance.",
    bullets: ["Fee structures and installments", "Concessions and refunds", "Collections and dues tracking"],
  },
  {
    id: "attendance",
    icon: "calendar",
    title: "Attendance",
    problem: "Paper attendance registers are time-consuming to maintain and hard to analyze.",
    solution: "Maintain attendance records for students across classes, courses, or batches.",
    bullets: ["Attendance for every class session", "Batch-wise records", "Easier attendance review"],
  },
  {
    id: "classes-batches",
    icon: "layers",
    title: "Classes and Batches",
    problem: "Organizing multiple classes, courses, and batches manually gets complex as you grow.",
    solution: "Organize your institution's classes, courses, and batches in a structured way.",
    bullets: ["Courses and batches", "Every batch linked to its course", "Classes and sections for schools"],
  },
  {
    id: "staff",
    icon: "users",
    title: "Teacher and Staff Management",
    problem: "Teaching and non-teaching staff records are often kept informally.",
    solution: "Maintain records of teaching and non-teaching staff involved in institution operations.",
    bullets: ["Staff directory", "Roles such as Teacher, Principal, and Accountant", "Branch Admin for multi-branch institutes"],
  },
  {
    id: "timetable",
    icon: "calendar",
    title: "Timetables",
    problem: "Manually coordinating timetables across classes and teachers is time-consuming.",
    solution: "Build timetables for every batch and let the system catch clashes before they happen.",
    bullets: ["Timetables for every class and batch", "Clash detection for teachers, rooms, and batches", "Fewer scheduling conflicts"],
  },
  {
    id: "exams",
    icon: "graduation",
    title: "Examination and Results",
    problem: "Compiling exam results manually from multiple sources is slow and error-prone.",
    solution: "Record examination details and results as part of academic administration.",
    bullets: ["Exams with subject-wise marks", "Results, with absences recorded separately", "Exams linked to the academic year"],
  },
  {
    id: "reports",
    icon: "chart",
    title: "Reports and Analytics",
    problem: "Generating academic and administrative reports manually takes significant staff time.",
    solution: "Use ready-made reports and a dashboard for every role.",
    bullets: ["19 ready-made reports", "Dashboards for each role", "Academic and administrative overview"],
  },
  {
    id: "parent-portal",
    icon: "users",
    title: "Parent Portal",
    problem: "Parents depend on phone calls and diaries to know about attendance, fees, and announcements.",
    solution: "Parents sign in to follow their child, read announcements, and receive messages and notifications from the institute.",
    bullets: ["Parent login", "Announcements and messages", "Notifications from the institute"],
  },
];

export interface InstitutionTypeProfile {
  id: string;
  label: string;
  description: string;
}

export const INSTITUTION_TYPES: InstitutionTypeProfile[] = [
  { id: "school", label: "School", description: "K-12 schools managing multiple classes, sections, and subjects." },
  { id: "college", label: "College", description: "Colleges managing courses, departments, and semester-based academics." },
  { id: "coaching", label: "Coaching Institute", description: "Coaching centers running focused exam-preparation batches." },
  { id: "tuition", label: "Tuition Classes", description: "Smaller tuition businesses managing a few subjects and batches." },
  { id: "home-tuition", label: "Home Tuition", description: "Individual tutors managing personal student rosters and schedules." },
  { id: "training", label: "Training Institute", description: "Institutes running skill-based or professional training courses." },
];
