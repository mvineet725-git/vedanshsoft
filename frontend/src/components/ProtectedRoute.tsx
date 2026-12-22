import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading, isUnreachable, retry } = useAuth();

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
          Try again
        </button>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}
