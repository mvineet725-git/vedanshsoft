import { lazy, Suspense, useLayoutEffect, useRef, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigationType } from "react-router-dom";
import { AuthProvider } from "./lib/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import LoadErrorBoundary from "./components/LoadErrorBoundary";

import HomePage from "./pages/HomePage";
import SolutionsOverviewPage from "./pages/SolutionsOverviewPage";
import SocietyManagementPage from "./pages/SocietyManagementPage";
import EducationManagementPage from "./pages/EducationManagementPage";
import ContactPage from "./pages/ContactPage";
import PricingPage from "./pages/PricingPage";

// Secondary pages are split into their own chunks: visitors following the
// core conversion path (Home -> Solutions -> Contact/Pricing) never need to
// download these until they actually navigate to them.
const AboutPage = lazy(() => import("./pages/AboutPage"));
const IndustriesPage = lazy(() => import("./pages/IndustriesPage"));
const FaqPage = lazy(() => import("./pages/FaqPage"));
const SocietyDemoPage = lazy(() => import("./pages/SocietyDemoPage"));
const EducationDemoPage = lazy(() => import("./pages/EducationDemoPage"));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage"));
const TermsOfUsePage = lazy(() => import("./pages/TermsOfUsePage"));
const TrustPage = lazy(() => import("./pages/TrustPage"));
const ResourcesPage = lazy(() => import("./pages/ResourcesPage"));
const BlogPage = lazy(() => import("./pages/BlogPage"));
const ArticlePage = lazy(() => import("./pages/ArticlePage"));
const CooperativeSocietyPage = lazy(() => import("./pages/CooperativeSocietyPage"));
const SchoolManagementPage = lazy(() => import("./pages/SchoolManagementPage"));
const CoachingInstitutePage = lazy(() => import("./pages/CoachingInstitutePage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

// Admin pages are split into their own chunk: public visitors (the vast
// majority of traffic on a lead-gen site) never download this code.
const AdminLoginPage = lazy(() => import("./pages/admin/AdminLoginPage"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage"));
const AdminEnquiriesPage = lazy(() => import("./pages/admin/AdminEnquiriesPage"));
const AdminEnquiryDetailPage = lazy(() => import("./pages/admin/AdminEnquiryDetailPage"));
const AdminUsersPage = lazy(() => import("./pages/admin/AdminUsersPage"));
const AdminChangePasswordPage = lazy(() => import("./pages/admin/AdminChangePasswordPage"));

// The admin area needs the database, which is not connected yet. Its routes are
// only registered when VITE_ENABLE_ADMIN=true (set it in .env.local for local
// work, and in Vercel once the API is live); otherwise /admin/* shows the 404 page.
const ADMIN_ENABLED = import.meta.env.VITE_ENABLE_ADMIN === "true";

// Old product URLs, kept working after the move to /societysphere and
// /educationsphere. Vercel answers these with a permanent (308) redirect first
// (frontend/vercel.json); this covers in-app navigation and local dev.
function RedirectTo({ to }: { to: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
}

// A new page opens at its top. Without this it opens as far down as the previous page was scrolled.
// Back and forward keep the position the browser remembers.
function ScrollToTop() {
  const { pathname } = useLocation();
  const isBackOrForward = useNavigationType() === "POP";
  const shownPath = useRef(pathname);

  useLayoutEffect(() => {
    if (pathname !== shownPath.current && !isBackOrForward) window.scrollTo({ top: 0, behavior: "instant" });
    shownPath.current = pathname;
  }, [pathname, isBackOrForward]);

  return null;
}

function PageFallback() {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
      <span className="spinner spinner-dark" />
    </div>
  );
}

function PageError() {
  return (
    <section className="section empty-state" role="alert">
      <h1 style={{ fontSize: "var(--fs-2xl)" }}>This page did not load</h1>
      <p style={{ marginTop: "var(--space-3)" }}>Please check your internet connection and try again.</p>
      <div style={{ display: "flex", gap: "var(--space-3)", justifyContent: "center", marginTop: "var(--space-6)" }}>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Reload the page
        </button>
        <a href="/" className="btn btn-secondary">
          Back to Home
        </a>
      </div>
    </section>
  );
}

// Shows a spinner while a page loads, and a message instead of a blank page if it cannot load.
function PageBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <LoadErrorBoundary resetKey={pathname} fallback={<PageError />}>
      <Suspense fallback={<PageFallback />}>{children}</Suspense>
    </LoadErrorBoundary>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToTop />
        <PageBoundary>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/solutions" element={<SolutionsOverviewPage />} />
            <Route path="/societysphere" element={<SocietyManagementPage />} />
            <Route path="/educationsphere" element={<EducationManagementPage />} />
            <Route path="/solutions/society-management" element={<RedirectTo to="/societysphere" />} />
            <Route path="/solutions/education-management" element={<RedirectTo to="/educationsphere" />} />
            <Route path="/industries" element={<IndustriesPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/demo/society" element={<SocietyDemoPage />} />
            <Route path="/demo/education" element={<EducationDemoPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms-of-use" element={<TermsOfUsePage />} />
            <Route path="/how-we-work" element={<TrustPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/articles" element={<BlogPage />} />
            <Route path="/articles/:slug" element={<ArticlePage />} />
            <Route path="/solutions/cooperative-housing-society-software" element={<CooperativeSocietyPage />} />
            <Route path="/solutions/school-management-software" element={<SchoolManagementPage />} />
            <Route path="/solutions/coaching-institute-management-software" element={<CoachingInstitutePage />} />

            {ADMIN_ENABLED && (
              <>
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/enquiries"
                  element={
                    <ProtectedRoute>
                      <AdminEnquiriesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/enquiries/:id"
                  element={
                    <ProtectedRoute>
                      <AdminEnquiryDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute>
                      <AdminUsersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/change-password"
                  element={
                    <ProtectedRoute>
                      <AdminChangePasswordPage />
                    </ProtectedRoute>
                  }
                />
              </>
            )}

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </PageBoundary>
      </AuthProvider>
    </BrowserRouter>
  );
}
