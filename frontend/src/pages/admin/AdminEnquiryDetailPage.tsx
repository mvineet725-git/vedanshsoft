import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import { api, errorText } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";
import { formatFollowUp } from "../../lib/followUp";
import {
  CLOSED_REASON_LABELS,
  ClosedReason,
  CONTACT_METHOD_LABELS,
  ENQUIRY_STATUS_BADGE_CLASS,
  ENQUIRY_STATUS_LABELS,
  PRODUCT_INTEREST_LABELS,
  EnquiryStatus,
  type EnquiryDetail,
} from "../../types/enquiry";

export default function AdminEnquiryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [enquiry, setEnquiry] = useState<EnquiryDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newNote, setNewNote] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  // "Closed" is saved together with its reason, so picking it first asks for the reason.
  const [isChoosingCloseReason, setIsChoosingCloseReason] = useState(false);
  const [followUpDraft, setFollowUpDraft] = useState("");
  const [isSavingFollowUp, setIsSavingFollowUp] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const loadEnquiry = () => {
    setIsLoading(true);
    api
      .get<EnquiryDetail>(`/api/enquiries/${id}`, true)
      .then((data) => {
        setEnquiry(data);
        setFollowUpDraft(data.nextFollowUpDate ? data.nextFollowUpDate.slice(0, 10) : "");
      })
      .catch(() => setError("Unable to load inquiry details."))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadEnquiry();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const onStatusChange = async (status: EnquiryStatus, closedReason: ClosedReason | null = null) => {
    if (!enquiry) return;
    setIsUpdatingStatus(true);
    try {
      const updated = await api.patch<EnquiryDetail>(
        `/api/enquiries/${enquiry.enquiryId}/status`,
        { status, closedReason: status === EnquiryStatus.Closed ? closedReason : null, version: enquiry.version },
        true
      );
      setEnquiry(updated);
      setError(null);
      setIsChoosingCloseReason(false);
    } catch (err) {
      setError(errorText(err, "Unable to update status."));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  /** Saves the date, or clears it when empty. */
  const onSaveFollowUp = async (date: string) => {
    if (!enquiry) return;
    setIsSavingFollowUp(true);
    try {
      const updated = await api.put<EnquiryDetail>(
        `/api/enquiries/${enquiry.enquiryId}/follow-up`,
        { nextFollowUpDate: date || null, version: enquiry.version },
        true
      );
      setEnquiry(updated);
      setFollowUpDraft(date);
      setError(null);
    } catch (err) {
      setError(errorText(err, "Unable to update follow-up date."));
    } finally {
      setIsSavingFollowUp(false);
    }
  };

  const onRemoveDetails = async () => {
    if (!enquiry) return;
    const question = `Permanently remove the personal details and notes of ${enquiry.fullName}? This cannot be undone.`;
    if (!window.confirm(question)) return;
    setIsRemoving(true);
    try {
      setEnquiry(await api.post<EnquiryDetail>(`/api/enquiries/${enquiry.enquiryId}/anonymise`, undefined, true));
      setFollowUpDraft("");
      setError(null);
    } catch (err) {
      setError(errorText(err, "Unable to remove the details."));
    } finally {
      setIsRemoving(false);
    }
  };

  const onAddNote = async () => {
    if (!enquiry || !newNote.trim()) return;
    setIsSavingNote(true);
    try {
      await api.post(`/api/enquiries/${enquiry.enquiryId}/notes`, { note: newNote.trim() }, true);
      setNewNote("");
      loadEnquiry();
    } catch (err) {
      setError(errorText(err, "Unable to save note."));
    } finally {
      setIsSavingNote(false);
    }
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div style={{ display: "flex", justifyContent: "center", padding: "3rem" }}>
          <span className="spinner spinner-dark" />
        </div>
      </AdminLayout>
    );
  }

  if (error && !enquiry) {
    return (
      <AdminLayout>
        <div className="alert alert-error">{error}</div>
      </AdminLayout>
    );
  }

  if (!enquiry) {
    return (
      <AdminLayout>
        <div className="empty-state">Inquiry not found.</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <Link to="/admin/enquiries" className="btn btn-ghost btn-sm" style={{ marginBottom: "var(--space-4)", paddingInline: 0 }}>
        &larr; Back to Inquiries
      </Link>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-6)" }}>
        <div>
          <h1 style={{ fontSize: "var(--fs-2xl)" }}>{enquiry.fullName}</h1>
          <p className="text-muted">Reference: {enquiry.enquiryReferenceNumber}</p>
        </div>
        <span className={`badge ${ENQUIRY_STATUS_BADGE_CLASS[enquiry.status]}`} style={{ fontSize: "var(--fs-sm)" }}>
          {ENQUIRY_STATUS_LABELS[enquiry.status]}
        </span>
      </div>

      {error && <div className="alert alert-error" role="alert" style={{ marginBottom: "var(--space-5)" }}>{error}</div>}

      {/* Two columns only where both fit; "anywhere" lets a long email address or link wrap. */}
      <div
        className="grid"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))",
          alignItems: "start",
          overflowWrap: "anywhere",
        }}
      >
        <div className="card">
          <h3 style={{ marginBottom: "var(--space-4)", fontSize: "var(--fs-lg)" }}>Inquiry Details</h3>
          <dl className="detail-list">
            <div><dt>Mobile</dt><dd>{enquiry.mobileNumber || "-"}</dd></div>
            <div><dt>Email</dt><dd>{enquiry.email ?? "-"}</dd></div>
            <div><dt>Organization</dt><dd>{enquiry.organizationName ?? "-"}</dd></div>
            <div><dt>Organization Type</dt><dd>{enquiry.organizationType ?? "-"}</dd></div>
            <div><dt>City</dt><dd>{enquiry.city ?? "-"}</dd></div>
            <div><dt>Product Interested In</dt><dd>{PRODUCT_INTEREST_LABELS[enquiry.productInterestedIn]}</dd></div>
            <div><dt>Preferred Contact Method</dt><dd>{enquiry.preferredContactMethod != null ? CONTACT_METHOD_LABELS[enquiry.preferredContactMethod] : "-"}</dd></div>
            <div><dt>Message</dt><dd>{enquiry.message ?? "-"}</dd></div>
            {(enquiry.utmSource || enquiry.utmMedium || enquiry.utmCampaign) && (
              <div>
                <dt>Campaign</dt>
                <dd>{[enquiry.utmCampaign, enquiry.utmSource, enquiry.utmMedium].filter(Boolean).join(" · ")}</dd>
              </div>
            )}
            <div><dt>Submitted</dt><dd>{new Date(enquiry.createdAt).toLocaleString("en-IN")}</dd></div>
            <div><dt>Last Updated</dt><dd>{new Date(enquiry.updatedAt).toLocaleString("en-IN")}</dd></div>
            <div>
              <dt>Next Follow-up</dt>
              <dd>{enquiry.nextFollowUpDate ? formatFollowUp(enquiry.nextFollowUpDate) : "Not scheduled"}</dd>
            </div>
          </dl>
          {enquiry.anonymisedAt ? (
            <p className="text-muted" style={{ marginTop: "var(--space-4)" }}>
              The personal details were removed on {new Date(enquiry.anonymisedAt).toLocaleDateString("en-IN")}.
            </p>
          ) : (
            user?.roles.includes("Admin") && (
              <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: "var(--space-4)", color: "var(--color-danger)" }}
                onClick={onRemoveDetails} disabled={isRemoving}>
                Remove personal details
              </button>
            )
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-5)" }}>
          <div className="card">
            <h3 style={{ marginBottom: "var(--space-4)", fontSize: "var(--fs-lg)" }}>Update Status</h3>
            <select
              className="form-select"
              value={isChoosingCloseReason ? EnquiryStatus.Closed : enquiry.status}
              disabled={isUpdatingStatus}
              onChange={(e) => {
                const status = Number(e.target.value) as EnquiryStatus;
                if (status === EnquiryStatus.Closed && enquiry.status !== EnquiryStatus.Closed) {
                  setIsChoosingCloseReason(true);
                } else {
                  setIsChoosingCloseReason(false);
                  onStatusChange(status);
                }
              }}
            >
              {Object.entries(ENQUIRY_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            {(enquiry.status === EnquiryStatus.Closed || isChoosingCloseReason) && (
              <label style={{ display: "block", marginTop: "var(--space-3)" }}>
                <span className="form-label">Why was it closed?</span>
                <select
                  className="form-select"
                  value={enquiry.closedReason ?? ""}
                  disabled={isUpdatingStatus}
                  onChange={(e) =>
                    onStatusChange(EnquiryStatus.Closed, e.target.value === "" ? null : (Number(e.target.value) as ClosedReason))
                  }
                >
                  <option value="">Choose a reason</option>
                  {Object.entries(CLOSED_REASON_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: "var(--space-4)", fontSize: "var(--fs-lg)" }}>Status History</h3>
            {enquiry.statusHistory.length === 0 ? (
              <p className="text-muted">No status changes yet.</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
                {enquiry.statusHistory.map((change, index) => (
                  <li key={`${change.changedAt}-${index}`} style={{ fontSize: "var(--fs-sm)" }}>
                    {ENQUIRY_STATUS_LABELS[change.fromStatus]} &rarr; <strong>{ENQUIRY_STATUS_LABELS[change.toStatus]}</strong>
                    {change.closedReason != null && <> ({CLOSED_REASON_LABELS[change.closedReason]})</>}
                    <span className="text-muted" style={{ display: "block", fontSize: "var(--fs-xs)" }}>
                      {change.changedBy} &middot; {new Date(change.changedAt).toLocaleString("en-IN")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: "var(--space-4)", fontSize: "var(--fs-lg)" }}>Next Follow-up Date</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-3)" }}>
              <input
                type="date"
                aria-label="Next follow-up date"
                className="form-input"
                style={{ flex: "1 1 200px" }}
                value={followUpDraft}
                onChange={(e) => setFollowUpDraft(e.target.value)}
              />
              <button className="btn btn-secondary btn-sm" onClick={() => onSaveFollowUp(followUpDraft)} disabled={isSavingFollowUp || !followUpDraft}>
                {isSavingFollowUp ? <span className="spinner spinner-dark" /> : "Save"}
              </button>
              {enquiry.nextFollowUpDate && (
                <button className="btn btn-ghost btn-sm" onClick={() => onSaveFollowUp("")} disabled={isSavingFollowUp}>
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: "var(--space-4)", fontSize: "var(--fs-lg)" }}>Follow-up Notes</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)", marginBottom: "var(--space-4)" }}>
              {enquiry.notes.length === 0 && <p className="text-muted">No notes yet.</p>}
              {enquiry.notes.map((note) => (
                <div key={note.enquiryNoteId} style={{ borderBottom: "1px solid var(--color-border)", paddingBottom: "var(--space-3)" }}>
                  <p style={{ fontSize: "var(--fs-sm)" }}>{note.note}</p>
                  <p className="text-muted" style={{ fontSize: "var(--fs-xs)", marginTop: "var(--space-1)" }}>
                    {note.createdBy} &middot; {new Date(note.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
            {!enquiry.anonymisedAt && <>
            <textarea
              className="form-textarea"
              placeholder="Add a follow-up note..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              style={{ marginBottom: "var(--space-3)" }}
            />
            <button className="btn btn-primary btn-sm" onClick={onAddNote} disabled={isSavingNote || !newNote.trim()}>
              {isSavingNote ? <span className="spinner" /> : "Add Note"}
            </button>
            </>}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
