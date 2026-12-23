import IndustryLandingTemplate, { type IndustryLandingContent } from "../components/IndustryLandingTemplate";
import { EnquirySource, ProductInterest } from "../types/enquiry";

const content: IndustryLandingContent = {
  pageKey: "coaching_institute",
  analyticsProduct: "education",
  path: "/solutions/coaching-institute-management-software",
  eyebrow: "EducationSphere for Coaching Institutes",
  headline: "Built for the Pace Coaching Institutes Actually Run At",
  intro:
    "Coaching institutes operate differently from schools — multiple concurrent batches by exam target or subject, rolling enrollment throughout the year, and attendance and mock-test results tracked batch by batch. Our software reflects that operating model.",
  distinctPoints: [
    {
      title: "Multiple Concurrent Batches by Exam or Subject",
      description:
        "A coaching institute often runs several batches simultaneously, organized by target exam, subject, or time slot rather than by grade level. Each batch has its own dates, capacity, teachers, and timetable.",
    },
    {
      title: "Rolling Enrollment, Not a Fixed Admission Cycle",
      description:
        "Unlike schools, coaching institutes frequently enroll students throughout the year as new batches start. Admissions and enrollment tracking accommodate this ongoing intake: a student can join a running batch at any time, and each enrollment keeps its own date and agreed fee.",
    },
    {
      title: "Batch-wise Attendance and Mock Tests",
      description:
        "Attendance is taken for every class session of each batch. Mock and practice tests are scheduled batch by batch, and the student progress report shows a student's attendance and published results together.",
    },
    {
      title: "Fee Structures per Batch or Course",
      description:
        "Coaching institutes commonly price by course or batch rather than a single annual fee, including installment plans. A weekend, crash-course, or morning batch can carry its own price; otherwise the course price applies.",
    },
  ],
  enquiryProduct: ProductInterest.EducationManagementSoftware,
  enquirySource: EnquirySource.EducationPage,
};

export default function CoachingInstitutePage() {
  return <IndustryLandingTemplate content={content} />;
}
