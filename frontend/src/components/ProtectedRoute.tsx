import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";

const CHANGE_PASSWORD = "/admin/change-password";

/** The admin pages inside it are only shown to someone who is signed in. */
export default function ProtectedRoute() {
  const { user, isLoading, isUnreachable, retry } = useAuth();
  const { pathname } = useLocation();

  if (isLoading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
        <span className="spinner spinner-dark" />
      </div>
    );
  }

  if (!user && isUnreachable) {
    return (
      <div className="empty-state" role="alert" style={{ padding: "4rem" }}>
        <p>The server did not answer. You are still signed in; please try again.</p>
        <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: "var(--space-4)" }} onClick={retry}>
          Try Again
        </button>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  // An administrator chose this password. Until it is replaced, the API answers nothing else either.
  if (user.mustChangePassword && pathname !== CHANGE_PASSWORD) {
    return <Navigate to={CHANGE_PASSWORD} replace />;
  }

  return <Outlet />;
}
