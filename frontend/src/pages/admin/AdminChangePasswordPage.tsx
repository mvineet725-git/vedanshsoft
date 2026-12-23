import { useState, type FormEvent } from "react";
import AdminLayout from "./AdminLayout";
import { api, errorText } from "../../lib/api";
import { useAuth, type Session } from "../../lib/AuthContext";

export default function AdminChangePasswordPage() {
  const { user, startSession } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setDone(false);
    if (newPassword.length < 10) {
      setError("The new password must be at least 10 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The two new passwords do not match.");
      return;
    }
    setIsSaving(true);
    try {
      // Every session ends with the old password; this one continues with the new token.
      startSession(await api.post<Session>("/api/auth/change-password", { currentPassword, newPassword }, true));
      setDone(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(errorText(err, "Unable to change the password."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminLayout>
      <h1 style={{ fontSize: "var(--fs-2xl)", marginBottom: "var(--space-5)" }}>Change Password</h1>
      {user?.mustChangePassword && (
        <p style={{ marginBottom: "var(--space-5)" }}>An administrator chose your password. Choose your own to continue.</p>
      )}
      <form className="card" onSubmit={onSubmit} style={{ maxWidth: "480px" }} noValidate>
        <div className="form-field">
          <label className="form-label" htmlFor="currentPassword">Current password</label>
          <input id="currentPassword" type="password" className="form-input" autoComplete="current-password"
            value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="newPassword">New password</label>
          <input id="newPassword" type="password" className="form-input" autoComplete="new-password"
            value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          <span className="form-hint">At least 10 characters, with an upper-case letter, a digit, and a symbol.</span>
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="confirmPassword">Repeat the new password</label>
          <input id="confirmPassword" type="password" className="form-input" autoComplete="new-password"
            value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {done && <p role="status" style={{ color: "var(--color-success)" }}>Your password has been changed. Other devices are signed out.</p>}
        <button type="submit" className="btn btn-primary" disabled={isSaving || !currentPassword || !newPassword}>
          {isSaving ? <span className="spinner" /> : "Change Password"}
        </button>
      </form>
    </AdminLayout>
  );
}
