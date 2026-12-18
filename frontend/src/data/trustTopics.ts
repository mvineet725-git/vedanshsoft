export interface TrustTopic {
  icon: "message" | "calendar" | "layers" | "wallet" | "shield" | "phone";
  question: string;
  answer: string;
}

export const TRUST_TOPICS: TrustTopic[] = [
  {
    icon: "message",
    question: "What does the software actually do?",
    answer:
      "SocietySphere, our society management system, helps housing societies manage residents, flats, maintenance billing, complaints, and notices. EducationSphere, our education management system, helps schools, colleges, coaching institutes, and tuition classes manage students, admissions, fees, attendance, and academic administration. You can explore both with our interactive, fictional-data demos before discussing a purchase.",
  },
  {
    icon: "calendar",
    question: "How does a product demonstration work?",
    answer:
      "Submit a demo request through any \"Request a Demo\" button on the site, including your product interest and organization details. Our team will contact you to schedule a live walkthrough tailored to your organization's requirements. You can also explore a self-guided, read-only demo with fictional sample data any time, without waiting for a call.",
  },
  {
    icon: "layers",
    question: "How are customization requests evaluated?",
    answer:
      "If your organization needs functionality beyond SocietySphere or EducationSphere, share your requirements through the inquiry form and select \"Custom Software Development.\" Our team will review feasibility, scope, and timeline with you directly before any commitment is made.",
  },
  {
    icon: "wallet",
    question: "How are pricing and commercial terms confirmed?",
    answer:
      "SocietySphere starts from ₹10,000 per society per year and EducationSphere from ₹15,000 per institute per year, with setup and training included. Your exact price depends on the size of your organization, the modules you need and any customization. Use our Pricing page to describe your requirements, and our team will follow up with an exact quote and commercial terms.",
  },
  {
    icon: "shield",
    question: "How is my organization's data handled?",
    answer:
      "When you submit the inquiry form, your details are emailed to our business inbox, and the form also prepares a WhatsApp message (or email) that you can send us yourself. The website does not keep a database of inquiries, and only authorized Vedansh Software Services personnel read them. See our Privacy Policy for full details on what is collected, why, and how you can request correction or deletion. Specific data-handling arrangements for implemented customer deployments are discussed and agreed during onboarding.",
  },
  {
    icon: "phone",
    question: "What support arrangements are available?",
    answer:
      "Setup and training are included with every plan. Ongoing assistance is discussed and agreed as part of your implementation plan. Contact our team to understand what's included for your specific requirement — we don't publish unverified response-time guarantees or support-tier claims on this website.",
  },
];
