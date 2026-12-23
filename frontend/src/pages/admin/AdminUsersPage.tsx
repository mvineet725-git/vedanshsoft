import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminLayout from "./AdminLayout";
import { api, errorText } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";

interface AdminUser {
  id: string;
  email: string;
  displayName?: string;
  roles: string[];
  disabledAt?: string | null;
  /** Set until the user has replaced the password that an administrator chose. */
  temporaryPasswordUntil?: string | null;
  contactsToday: number;
  contactsBusiestDay: number | null;
  busiestDay: string | null;
}

const EMPTY_USER = { email: "", displayName: "", role: "Staff", password: "" };
const dayText = (day: string) => new Date(day).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const PASSWORD_HINT = "At least 10 characters, with an upper-case letter, a digit, and a symbol. It works for 7 days, and they must choose their own when they sign in.";

function statusText({ disabledAt, temporaryPasswordUntil: until }: AdminUser) {
  if (disabledAt) return "Disabled";
  if (!until) return "Active";
  return new Date(until) > new Date() ? `First password, until ${dayText(until)}` : "First password expired";
}

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [draft, setDraft] = useState(EMPTY_USER);
  const [resetFor, setResetFor] = useState<AdminUser | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const load = useCallback(async () => {
    try {
      setUsers(await api.get<AdminUser[]>("/api/admin/users", true));
    } catch (err) {
      setError(errorText(err, "Unable to load users."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (action: () => Promise<unknown>, done: string) => {
    setError(null);
    setMessage(null);
    setIsSaving(true);
    try {
      await action();
      setMessage(done);
      await load();
      return true;
    } catch (err) {
      setError(errorText(err, "Unable to save the change."));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const onCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => api.post("/api/admin/users", draft, true), `${draft.email} can now sign in.`)) setDraft(EMPTY_USER);
  };

  const onReset = async (event: FormEvent) => {
    event.preventDefault();
    if (!resetFor) return;
    const path = `/api/admin/users/${resetFor.id}/reset-password`;
    if (await run(() => api.post(path, { newPassword }, true), `The password of ${resetFor.email} was changed.`)) {
      setResetFor(null);
      setNewPassword("");
    }
  };

  const onToggle = (user: AdminUser) => {
    const action = user.disabledAt ? "enable" : "disable";
    if (action === "disable" && !window.confirm(`Disable ${user.email}? They are signed out at once.`)) return;
    void run(() => api.post(`/api/admin/users/${user.id}/${action}`, undefined, true), `${user.email} was ${action}d.`);
  };

  return (
    <AdminLayout>
      <h1 style={{ fontSize: "var(--fs-2xl)", marginBottom: "var(--space-5)" }}>Users</h1>
      {error && <div className="alert alert-error" role="alert" style={{ marginBottom: "var(--space-5)" }}>{error}</div>}
      {message && <p role="status" style={{ color: "var(--color-success)", marginBottom: "var(--space-5)" }}>{message}</p>}

      <div className="card" style={{ padding: 0, marginBottom: "var(--space-6)" }}>
        <div className="data-table-wrap" style={{ border: "none" }}>
          <table className="data-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Contacts seen</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {!users && !error && (
                <tr><td colSpan={6} className="empty-state"><span className="spinner spinner-dark" /></td></tr>
              )}
              {users?.map((user) => (
                <tr key={user.id}>
                  <td>{user.displayName || "-"}</td>
                  <td>{user.email}</td>
                  <td>{user.roles.join(", ")}</td>
                  <td>{statusText(user)}</td>
                  <td>
                    {user.contactsToday.toLocaleString("en-IN")} today
                    {user.busiestDay && (
                      <div className="text-muted">most: {user.contactsBusiestDay?.toLocaleString("en-IN")} on {dayText(user.busiestDay)}</div>
                    )}
                  </td>
                  <td>
                    {user.email === me?.email ? (
                      <span className="text-muted">You</span>
                    ) : (
                      <div style={{ display: "flex", gap: "var(--space-2)" }}>
                        <button type="button" className="btn btn-secondary btn-sm" disabled={isSaving} onClick={() => { setResetFor(user); setNewPassword(""); }}>
                          Reset Password
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" disabled={isSaving} onClick={() => onToggle(user)}>
                          {user.disabledAt ? "Enable" : "Disable"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="form-hint" style={{ marginBottom: "var(--space-6)" }}>
        Contacts seen: how many different contacts someone has opened, in lists, details, or an export. A number far
        above their normal work can mean that the list is being copied. Kept for 90 days.
      </p>

      {resetFor && (
        <form className="card" onSubmit={onReset} style={{ maxWidth: "480px", marginBottom: "var(--space-6)" }}>
          <h2 style={{ fontSize: "var(--fs-lg)", marginBottom: "var(--space-4)" }}>New Password for {resetFor.email}</h2>
          <div className="form-field">
            <label className="form-label" htmlFor="resetPassword">New password</label>
            <input id="resetPassword" type="password" className="form-input" autoComplete="new-password" required
              value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            <span className="form-hint">{PASSWORD_HINT} They are signed out everywhere.</span>
          </div>
          <div style={{ display: "flex", gap: "var(--space-3)" }}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={isSaving}>Save Password</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setResetFor(null)}>Cancel</button>
          </div>
        </form>
      )}

      <form className="card" onSubmit={onCreate} style={{ maxWidth: "480px" }}>
        <h2 style={{ fontSize: "var(--fs-lg)", marginBottom: "var(--space-4)" }}>Add a User</h2>
        <div className="form-field">
          <label className="form-label" htmlFor="userName">Name</label>
          <input id="userName" className="form-input" autoComplete="off" required maxLength={120}
            value={draft.displayName} onChange={(e) => setDraft({ ...draft, displayName: e.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="userEmail">Email address</label>
          <input id="userEmail" type="email" className="form-input" autoComplete="off" required maxLength={254}
            value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="userRole">Role</label>
          <select id="userRole" className="form-select" value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })}>
            <option value="Staff">Staff: view and update inquiries</option>
            <option value="Admin">Admin: also export, remove details, and manage users</option>
          </select>
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="userPassword">First password</label>
          <input id="userPassword" type="password" className="form-input" autoComplete="new-password" required
            value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} />
          <span className="form-hint">{PASSWORD_HINT}</span>
        </div>
        <button type="submit" className="btn btn-primary" disabled={isSaving}>Add User</button>
      </form>
    </AdminLayout>
  );
}
