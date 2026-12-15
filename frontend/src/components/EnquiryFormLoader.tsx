import { lazy, Suspense, type ComponentProps } from "react";
import type MultiStepEnquiryFormComponent from "./MultiStepEnquiryForm";
import "./EnquiryFormLoader.css";

// The inquiry form and its validation libraries (react-hook-form, zod) are the largest part of
// the site's JavaScript, but most visitors only reach the form after scrolling. Loading it as a
// separate chunk keeps it out of the first download; the chunk starts loading as soon as a page
// that shows the form renders.
const MultiStepEnquiryForm = lazy(() => import("./MultiStepEnquiryForm"));

type Props = ComponentProps<typeof MultiStepEnquiryFormComponent>;

export default function EnquiryFormLoader(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="enquiry-form-placeholder" role="status" aria-live="polite">
          Loading the inquiry form…
        </div>
      }
    >
      <MultiStepEnquiryForm {...props} />
    </Suspense>
  );
}
