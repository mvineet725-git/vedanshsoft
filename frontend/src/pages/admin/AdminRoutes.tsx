import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "../../components/ProtectedRoute";
import { AuthProvider } from "../../lib/AuthContext";

const AdminLoginPage = lazy(() => import("./AdminLoginPage"));
const AdminDashboardPage = lazy(() => import("./AdminDashboardPage"));
const AdminEnquiriesPage = lazy(() => import("./AdminEnquiriesPage"));
const AdminEnquiryDetailPage = lazy(() => import("./AdminEnquiryDetailPage"));
const AdminUsersPage = lazy(() => import("./AdminUsersPage"));
const AdminChangePasswordPage = lazy(() => import("./AdminChangePasswordPage"));
const NotFoundPage = lazy(() => import("../NotFoundPage"));

/** Everything below /admin. Public visitors never download this code (see App.tsx). */
export default function AdminRoutes() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<AdminLoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="enquiries" element={<AdminEnquiriesPage />} />
          <Route path="enquiries/:id" element={<AdminEnquiryDetailPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="change-password" element={<AdminChangePasswordPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  );
}
