import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "./supabase";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const NAVY      = "#0d1f4e";
const NAVY_DARK = "#091537";
const GOLD      = "#c9a84c";
const GOLD_LT   = "#f0c060";
const BORDER    = "#e2e8f4";
const MUTED     = "#7a8299";
const OFF       = "#f7f8fc";
const STORAGE_BUCKET = "applicant-documents";

const STAGES = [
  { key: "lead",          label: "Inquiry",        color: "#64748b", bg: "#f1f5f9" },
  { key: "inquiring",     label: "Inquiring",       color: "#3b82f6", bg: "#dbeafe" },
  { key: "counseling",    label: "Counseling",      color: "#8b5cf6", bg: "#ede9fe" },
  { key: "documentation", label: "Documentation",   color: "#d97706", bg: "#fef3c7" },
  { key: "applied",       label: "Applied",         color: "#0ea5e9", bg: "#e0f2fe" },
  { key: "visa",          label: "Visa Process",    color: "#f97316", bg: "#fff7ed" },
  { key: "class",         label: "Class/Enrolled",  color: "#16a34a", bg: "#dcfce7" },
  { key: "abroad",        label: "Abroad",          color: "#7c3aed", bg: "#ede9fe" },
];

const VISA_STATUSES = {
  pending:    { label: "Pending",    color: "#64748b", bg: "#f1f5f9" },
  preparing:  { label: "Preparing",  color: "#d97706", bg: "#fef3c7" },
  submitted:  { label: "Submitted",  color: "#3b82f6", bg: "#dbeafe" },
  processing: { label: "Processing", color: "#8b5cf6", bg: "#ede9fe" },
  approved:   { label: "Approved",   color: "#16a34a", bg: "#dcfce7" },
  rejected:   { label: "Rejected",   color: "#ef4444", bg: "#fef2f2" },
};

const DOCS_REQUIRED = [
  { id: "passport",       label: "Passport",                    hint: "Valid for 2+ years" },
  { id: "transcripts",    label: "Academic Transcripts",        hint: "All certificates included" },
  { id: "bank_statement", label: "Bank Statement",              hint: "Last 6 months" },
  { id: "bank_balance",   label: "Bank Balance Certificate",    hint: "Issued by your bank" },
  { id: "sop",            label: "Statement of Purpose",        hint: "SOP — university specific" },
  { id: "cv",             label: "CV / Resume",                 hint: "Up to date" },
  { id: "photos",         label: "Passport Photos",             hint: "Digital, passport size" },
  { id: "birth_cert",     label: "Birth Certificate",           hint: "Certified copy" },
  { id: "citizenship",    label: "Citizenship / National ID",   hint: "Front & back" },
  { id: "noc",            label: "NOC / Recommendation Letter", hint: "From employer or institution" },
  { id: "ielts",          label: "Language Test Score",         hint: "IELTS / PTE / TOPIK / JLPT" },
  { id: "offer_letter",   label: "Offer Letter",                hint: "From university / institution" },
  { id: "visa_form",      label: "Visa Application Form",       hint: "Completed & signed" },
  { id: "medical",        label: "Medical Certificate",         hint: "Authorised physician" },
];

// ─── SVG ICONS (no emoji, no external deps beyond lucide) ────────────────────

const Icon = {
  GradCap: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
    </svg>
  ),
  LogOut: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
  Star: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  File: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
    </svg>
  ),
  CreditCard: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>
    </svg>
  ),
  Calendar: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  Book: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
    </svg>
  ),
  Upload: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>
    </svg>
  ),
  Eye: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  Download: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  X: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  Check: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  Clock: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  Minus: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  AlertCircle: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
  ),
  Plane: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21 4 19 2c-2-2-4-2-5.5-.5L10 5 1.8 6.2A1 1 0 0 0 1 7.2l.7 2.8a1 1 0 0 0 .8.7l3.5.4 1.2 3.5a1 1 0 0 0 .7.8l2.8.7a1 1 0 0 0 1-.2L17.8 19z"/>
    </svg>
  ),
  Mail: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  Phone: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13 19.79 19.79 0 0 1 1.61 4.4 2 2 0 0 1 3.6 2.21l3-.01a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 9a16 16 0 0 0 6.06 6.06l.91-.91a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 21.73 16.92z"/>
    </svg>
  ),
  Paperclip: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
    </svg>
  ),
  User: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  Shield: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  Refresh: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
    </svg>
  ),
  Image: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
    </svg>
  ),
  Globe: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  ),
  ChevronDown: (p) => (
    <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9"/>
    </svg>
  ),
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function sz(px) { return { width: px, height: px }; }

function relTime(iso) {
  if (!iso) return "";
  const d = Date.now() - new Date(iso).getTime();
  const m = Math.floor(d / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-NP", { month: "short", day: "numeric", year: "numeric" });
}

function formatBytes(b) {
  if (!b) return "";
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1048576).toFixed(1)} MB`;
}

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-NP", { year: "numeric", month: "short", day: "numeric" });
}

function todayStr() { return new Date().toISOString().split("T")[0]; }

// ─── SMALL COMPONENTS ─────────────────────────────────────────────────────────

function Badge({ color, bg, children, style = {} }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px",
      fontSize: "11px", fontWeight: "700", color, background: bg,
      padding: "3px 10px", borderRadius: "20px", whiteSpace: "nowrap", ...style }}>
      {children}
    </span>
  );
}

function Spinner({ size = 20, color = MUTED }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
      strokeWidth="2.5" strokeLinecap="round"
      style={{ animation: "spin 0.75s linear infinite", display: "inline-block" }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
    </svg>
  );
}

function EmptyState({ icon: IconComp, title, body }) {
  return (
    <div style={{ textAlign: "center", padding: "52px 24px", color: MUTED }}>
      <div style={{ width: "52px", height: "52px", borderRadius: "14px",
        background: "#f1f5f9", display: "flex", alignItems: "center",
        justifyContent: "center", margin: "0 auto 14px" }}>
        <IconComp style={{ ...sz(24), color: "#cbd5e1" }} />
      </div>
      <div style={{ fontSize: "15px", fontWeight: "700", color: NAVY, marginBottom: "6px" }}>{title}</div>
      <div style={{ fontSize: "13px", color: MUTED, maxWidth: "280px", margin: "0 auto", lineHeight: 1.6 }}>{body}</div>
    </div>
  );
}

function DocStatusPill({ status }) {
  const map = {
    submitted:    { label: "Submitted",  color: "#16a34a", bg: "#dcfce7", I: Icon.Check },
    draft:        { label: "In Review",  color: "#d97706", bg: "#fef3c7", I: Icon.Clock },
    not_required: { label: "Not Required", color: "#94a3b8", bg: "#f1f5f9", I: Icon.Minus },
    missing:      { label: "Missing",    color: "#ef4444", bg: "#fef2f2", I: Icon.AlertCircle },
  };
  const s = map[status] || map.missing;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px",
      fontSize: "11px", fontWeight: "700", color: s.color, background: s.bg,
      padding: "3px 9px", borderRadius: "20px", whiteSpace: "nowrap" }}>
      <s.I style={{ ...sz(11), color: s.color }} /> {s.label}
    </span>
  );
}

function FileTypeIcon({ name = "" }) {
  const ext = name.split(".").pop().toLowerCase();
  if (["jpg","jpeg","png","gif","webp"].includes(ext))
    return <Icon.Image style={{ ...sz(16), color: "#8b5cf6" }} />;
  if (ext === "pdf")
    return <Icon.File style={{ ...sz(16), color: "#ef4444" }} />;
  return <Icon.File style={{ ...sz(16), color: MUTED }} />;
}

// ─── DOCUMENT VIEWER MODAL ────────────────────────────────────────────────────

function DocumentViewer({ url, name, onClose }) {
  const ext = (name || "").split(".").pop().toLowerCase();
  const isImage = ["jpg","jpeg","png","gif","webp"].includes(ext);
  const isPdf = ext === "pdf";

  useEffect(() => {
    const handler = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)",
      display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", zIndex: 9000, padding: "20px",
    }}>
      <div style={{ width: "100%", maxWidth: "920px" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between",
          alignItems: "center", marginBottom: "12px", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px",
            color: "#fff", fontSize: "14px", fontWeight: "600", minWidth: 0 }}>
            <FileTypeIcon name={name} />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
          </div>
          <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
            <a href={url} download={name} target="_blank" rel="noopener noreferrer"
              style={{ display: "flex", alignItems: "center", gap: "6px",
                padding: "8px 14px", background: GOLD, color: NAVY,
                borderRadius: "8px", fontSize: "12px", fontWeight: "700",
                textDecoration: "none", fontFamily: "inherit" }}>
              <Icon.Download style={{ ...sz(13), color: NAVY }} /> Download
            </a>
            <button onClick={onClose} style={{ width: "36px", height: "36px",
              background: "rgba(255,255,255,0.12)", border: "none", borderRadius: "8px",
              color: "#fff", cursor: "pointer", display: "flex",
              alignItems: "center", justifyContent: "center" }}>
              <Icon.X style={{ ...sz(16), color: "#fff" }} />
            </button>
          </div>
        </div>
        {/* Content */}
        <div style={{ borderRadius: "12px", overflow: "hidden",
          background: "#fff", maxHeight: "78vh" }}>
          {isImage ? (
            <img src={url} alt={name} style={{ width: "100%", objectFit: "contain",
              maxHeight: "78vh", display: "block" }} />
          ) : isPdf ? (
            <iframe src={url} title={name} style={{ width: "100%", height: "78vh", border: "none" }} />
          ) : (
            <div style={{ padding: "48px", textAlign: "center" }}>
              <Icon.File style={{ ...sz(48), color: "#e2e8f0", margin: "0 auto 16px", display: "block" }} />
              <div style={{ fontSize: "14px", fontWeight: "600", color: NAVY, marginBottom: "8px" }}>{name}</div>
              <div style={{ fontSize: "13px", color: MUTED, marginBottom: "20px" }}>
                Preview not available. Download to open.
              </div>
              <a href={url} download={name} style={{ display: "inline-flex",
                alignItems: "center", gap: "6px", padding: "10px 20px",
                background: NAVY, color: "#fff", borderRadius: "8px",
                textDecoration: "none", fontSize: "13px", fontWeight: "700" }}>
                <Icon.Download style={{ ...sz(14), color: "#fff" }} /> Download File
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── UPLOAD AREA ──────────────────────────────────────────────────────────────

function UploadArea({ applicantId, docId, onDone }) {
  const inputRef = useRef(null);   // ← FIXED: was a plain object, not useRef
  const [dragging, setDragging]   = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress]   = useState(0);
  const [error, setError]         = useState("");

  async function upload(file) {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { setError("File too large — maximum 20 MB"); return; }
    const allowed = ["application/pdf","image/jpeg","image/png","image/webp","image/gif",
      "application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    if (!allowed.includes(file.type)) { setError("File type not supported"); return; }

    setUploading(true); setError(""); setProgress(10);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${applicantId}/${docId}/${Date.now()}_${safeName}`;

      setProgress(30);
      const { error: upErr } = await supabase.storage
        .from(STORAGE_BUCKET).upload(path, file, { upsert: false, contentType: file.type });
      if (upErr) throw upErr;

      setProgress(70);
      const { data: { publicUrl } } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);

      const { data: inserted, error: dbErr } = await supabase
        .from("applicant_document_files").insert({
          applicant_id: applicantId, doc_id: docId,
          file_name: file.name, file_path: path,
          file_url: publicUrl, file_size: file.size, file_type: file.type,
        }).select().single();
      if (dbErr) throw dbErr;

      // Upsert doc status to "draft" (won't downgrade a submitted doc)
      await supabase.from("applicant_documents").upsert(
        { applicant_id: applicantId, doc_id: docId, status: "draft" },
        { onConflict: "applicant_id,doc_id", ignoreDuplicates: false }
      );

      setProgress(100);
      onDone?.(inserted);
    } catch (err) {
      setError(err.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 600);
    }
  }

  return (
    <div>
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); upload(e.dataTransfer.files[0]); }}
        onClick={() => !uploading && inputRef.current?.click()}
        style={{
          border: `2px dashed ${dragging ? NAVY : BORDER}`,
          borderRadius: "10px", padding: "20px", textAlign: "center",
          cursor: uploading ? "default" : "pointer",
          background: dragging ? `${NAVY}0a` : "#fafbfe",
          transition: "all 0.15s",
        }}>
        <input ref={inputRef} type="file" style={{ display: "none" }}
          onChange={e => upload(e.target.files[0])} disabled={uploading}
          accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" />
        {uploading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
            <Spinner size={22} color={NAVY} />
            <div style={{ fontSize: "13px", color: NAVY, fontWeight: "600" }}>Uploading…</div>
            <div style={{ width: "100%", height: "4px", background: BORDER, borderRadius: "2px", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${progress}%`,
                background: `linear-gradient(90deg, ${NAVY}, #4f6ef7)`,
                borderRadius: "2px", transition: "width 0.3s" }} />
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "40px", height: "40px", borderRadius: "10px",
              background: dragging ? `${NAVY}15` : "#f1f5f9",
              display: "flex", alignItems: "center", justifyContent: "center",
              marginBottom: "2px" }}>
              <Icon.Upload style={{ ...sz(18), color: dragging ? NAVY : MUTED }} />
            </div>
            <div style={{ fontSize: "13px", fontWeight: "600", color: NAVY }}>
              {dragging ? "Drop to upload" : "Drop file or click to browse"}
            </div>
            <div style={{ fontSize: "11px", color: MUTED }}>PDF, JPG, PNG, DOC — max 20 MB</div>
          </div>
        )}
      </div>
      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "5px",
          fontSize: "12px", color: "#ef4444", marginTop: "6px" }}>
          <Icon.AlertCircle style={{ ...sz(12), color: "#ef4444" }} /> {error}
        </div>
      )}
    </div>
  );
}

// ─── STAT CARD ────────────────────────────────────────────────────────────────

function StatCard({ IconComp, label, value, sub, color, bg }) {
  return (
    <div style={{ background: "#fff", borderRadius: "14px", padding: "18px 20px",
      border: `1px solid ${BORDER}`, boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
      <div style={{ display: "flex", alignItems: "center",
        justifyContent: "space-between", marginBottom: "12px" }}>
        <span style={{ fontSize: "11px", fontWeight: "700", color: MUTED,
          textTransform: "uppercase", letterSpacing: "0.4px" }}>{label}</span>
        <div style={{ width: "32px", height: "32px", borderRadius: "9px",
          background: bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <IconComp style={{ ...sz(15), color }} />
        </div>
      </div>
      <div style={{ fontSize: "21px", fontWeight: "800", color: NAVY, marginBottom: "3px",
        letterSpacing: "-0.5px" }}>{value}</div>
      <div style={{ fontSize: "11px", color: MUTED, lineHeight: 1.4 }}>{sub}</div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

export default function StudentPortal({ user, onLogout }) {
  const [applicant,     setApplicant]     = useState(null);
  const [docs,          setDocs]          = useState({});
  const [docFiles,      setDocFiles]      = useState({});
  const [notes,         setNotes]         = useState([]);
  const [payments,      setPayments]      = useState([]);
  const [appointments,  setAppointments]  = useState([]);
  const [sessions,      setSessions]      = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [loadErr,       setLoadErr]       = useState("");
  const [activeTab,     setActiveTab]     = useState("overview");
  const [expandedDoc,   setExpandedDoc]   = useState(null);
  const [viewer,        setViewer]        = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true); setLoadErr("");
    try {
      const { data: profile, error: profErr } = await supabase
        .from("staff_profiles").select("applicant_id").eq("user_id", user.id).single();

      if (profErr || !profile?.applicant_id) {
        setLoadErr("Your account isn't linked to an application yet.");
        setLoading(false); return;
      }

      const aid = profile.applicant_id;

      const [
        appRes, docRes, fileRes, noteRes, payRes, aptRes, sessRes,
      ] = await Promise.all([
        supabase.from("applicants").select("*").eq("id", aid).single(),
        supabase.from("applicant_documents").select("*").eq("applicant_id", aid),
        supabase.from("applicant_document_files").select("*").eq("applicant_id", aid).order("created_at", { ascending: false }),
        supabase.from("applicant_notes").select("*").eq("applicant_id", aid).order("created_at", { ascending: false }),
        supabase.from("payments").select("*").eq("applicant_id", aid).order("date", { ascending: false }),
        supabase.from("appointments").select("*").eq("applicant_id", aid).order("date"),
        supabase.from("counseling_sessions").select("*").eq("applicant_id", aid).order("created_at", { ascending: false }),
      ]);

      if (appRes.error) throw appRes.error;
      setApplicant(appRes.data);

      const docMap = {};
      (docRes.data || []).forEach(r => { docMap[r.doc_id] = r.status; });
      setDocs(docMap);

      const fMap = {};
      (fileRes.data || []).forEach(r => {
        if (!fMap[r.doc_id]) fMap[r.doc_id] = [];
        fMap[r.doc_id].push(r);
      });
      setDocFiles(fMap);

      setNotes(noteRes.data || []);
      setPayments(payRes.data || []);
      setAppointments(aptRes.data || []);
      setSessions(sessRes.data || []);
    } catch (err) {
      console.error("StudentPortal load error:", err);
      setLoadErr("Failed to load your data. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => { loadData(); }, [loadData]);

  async function openFile(fileRow) {
    try {
      const { data } = await supabase.storage
        .from(STORAGE_BUCKET).createSignedUrl(fileRow.file_path, 3600);
      setViewer({ url: data?.signedUrl || fileRow.file_url, name: fileRow.file_name });
    } catch {
      setViewer({ url: fileRow.file_url, name: fileRow.file_name });
    }
  }

  function handleFileUploaded(fileRow) {
    setDocFiles(prev => ({ ...prev, [fileRow.doc_id]: [fileRow, ...(prev[fileRow.doc_id] || [])] }));
    setDocs(prev => ({ ...prev, [fileRow.doc_id]: prev[fileRow.doc_id] === "submitted" ? "submitted" : "draft" }));
  }

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center",
        justifyContent: "center", background: OFF, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        <div style={{ textAlign: "center" }}>
          <Spinner size={36} color={NAVY} />
          <div style={{ marginTop: "14px", fontSize: "14px", color: MUTED, fontWeight: "500" }}>
            Loading your portal…
          </div>
        </div>
      </div>
    );
  }

  // ── Error / No applicant ──────────────────────────────────────────────────
  if (loadErr || !applicant) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center",
        justifyContent: "center", background: OFF, fontFamily: "'Plus Jakarta Sans', sans-serif",
        padding: "24px" }}>
        <div style={{ textAlign: "center", maxWidth: "400px" }}>
          <div style={{ width: "64px", height: "64px", borderRadius: "16px",
            background: "#fef2f2", display: "flex", alignItems: "center",
            justifyContent: "center", margin: "0 auto 16px" }}>
            <Icon.AlertCircle style={{ ...sz(28), color: "#ef4444" }} />
          </div>
          <div style={{ fontSize: "18px", fontWeight: "700", color: NAVY, marginBottom: "8px" }}>
            {loadErr ? "Something went wrong" : "No application found"}
          </div>
          <div style={{ fontSize: "14px", color: MUTED, lineHeight: 1.6, marginBottom: "20px" }}>
            {loadErr || "Your account isn't linked to an application yet. Please contact your counselor."}
          </div>
          {loadErr && (
            <button onClick={loadData} style={{ display: "inline-flex", alignItems: "center",
              gap: "7px", padding: "10px 20px", background: NAVY, color: "#fff",
              border: "none", borderRadius: "9px", cursor: "pointer",
              fontSize: "13px", fontWeight: "600", fontFamily: "inherit" }}>
              <Icon.Refresh style={{ ...sz(14), color: "#fff" }} /> Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── Computed values ───────────────────────────────────────────────────────
  const stageIdx      = STAGES.findIndex(s => s.key === applicant.stage);
  const currentStage  = STAGES[Math.max(stageIdx, 0)];
  const progress      = Math.round(((stageIdx + 1) / STAGES.length) * 100);
  const docsSubmitted = DOCS_REQUIRED.filter(d => docs[d.id] === "submitted").length;
  const docsInReview  = DOCS_REQUIRED.filter(d => docs[d.id] === "draft").length;
  const docsMissing   = DOCS_REQUIRED.length - docsSubmitted - docsInReview;
  const docPct        = Math.round((docsSubmitted / DOCS_REQUIRED.length) * 100);
  const totalFiles    = Object.values(docFiles).reduce((s, a) => s + a.length, 0);
  const today         = todayStr();
  const totalPaid     = payments.filter(p => p.status === "paid").reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const pendingPay    = payments.filter(p => p.status !== "paid").reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const upcomingApts  = appointments.filter(a => a.date >= today);
  const pastApts      = appointments.filter(a => a.date < today);
  const nextApt       = upcomingApts[0];
  const visaInfo      = applicant.visa_status ? VISA_STATUSES[applicant.visa_status] : null;
  const initials      = (applicant.name || "S").split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase();

  const TABS = [
    { key: "overview",      label: "Overview",      I: Icon.Star },
    { key: "documents",     label: "Documents",     I: Icon.File,       badge: docsMissing > 0 ? docsMissing : null },
    { key: "payments",      label: "Payments",      I: Icon.CreditCard, badge: pendingPay > 0 ? "!" : null },
    { key: "appointments",  label: "Appointments",  I: Icon.Calendar,   badge: upcomingApts.length > 0 ? upcomingApts.length : null },
    { key: "notes",         label: "Notes",         I: Icon.Book,       badge: notes.length > 0 ? notes.length : null },
  ];

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh",
      background: OFF, color: NAVY }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes fadeUp  { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        * { box-sizing: border-box; }
        .sp-tab   { transition: color 0.15s, border-color 0.15s; }
        .sp-tab:hover:not(.sp-tab-active) { color: ${NAVY} !important; background: ${OFF} !important; }
        .sp-docrow { transition: background 0.12s; }
        .sp-docrow:hover { background: #f0f4ff !important; }
        .sp-filerow:hover { background: #edfdf4 !important; }
        .sp-btn { transition: opacity 0.15s, transform 0.1s; }
        .sp-btn:hover { opacity: 0.88; transform: translateY(-1px); }
        .sp-btn:active { transform: translateY(0); }
        @media (max-width: 640px) {
          .sp-stats-grid { grid-template-columns: 1fr 1fr !important; }
          .sp-overview-grid { grid-template-columns: 1fr !important; }
          .sp-pay-grid { grid-template-columns: 1fr !important; }
          .sp-hero-inner { flex-direction: column !important; }
          .sp-hero-right { text-align: left !important; }
          .sp-stage-dots { display: none !important; }
        }
        @media (max-width: 400px) {
          .sp-stats-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Document viewer modal */}
      {viewer && <DocumentViewer url={viewer.url} name={viewer.name} onClose={() => setViewer(null)} />}

      {/* ── TOP NAV ──────────────────────────────────────────────────────── */}
      <nav style={{ background: NAVY_DARK, height: "58px", padding: "0 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 200,
        boxShadow: "0 2px 20px rgba(9,21,55,0.5)" }}>
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: "34px", height: "34px", borderRadius: "9px",
            background: `linear-gradient(135deg, ${GOLD} 0%, ${GOLD_LT} 100%)`,
            display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon.GradCap style={{ ...sz(18), color: NAVY_DARK }} />
          </div>
          <div>
            <div style={{ fontSize: "14px", fontWeight: "800", color: "#fff",
              letterSpacing: "-0.3px", lineHeight: 1.1 }}>GP Student Portal</div>
            <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)",
              letterSpacing: "0.5px", textTransform: "uppercase" }}>Global Pathway Education</div>
          </div>
        </div>
        {/* User + logout */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ width: "32px", height: "32px", borderRadius: "50%",
              background: `linear-gradient(135deg, ${GOLD} 0%, ${GOLD_LT} 100%)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "12px", fontWeight: "800", color: NAVY_DARK, flexShrink: 0 }}>
              {initials}
            </div>
            <span style={{ fontSize: "13px", color: "rgba(255,255,255,0.8)",
              fontWeight: "600", display: window.innerWidth < 480 ? "none" : "block" }}>
              {applicant.name}
            </span>
          </div>
          <button onClick={onLogout} className="sp-btn"
            style={{ display: "flex", alignItems: "center", gap: "6px",
              padding: "7px 13px", background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)", borderRadius: "8px",
              color: "rgba(255,255,255,0.65)", cursor: "pointer",
              fontSize: "12px", fontWeight: "600", fontFamily: "inherit" }}>
            <Icon.LogOut style={{ ...sz(13), color: "rgba(255,255,255,0.65)" }} />
            <span>Sign out</span>
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: "1080px", margin: "0 auto", padding: "28px 20px 48px" }}>

        {/* ── HERO CARD ──────────────────────────────────────────────────── */}
        <div style={{ background: `linear-gradient(140deg, ${NAVY_DARK} 0%, #1e3a7a 100%)`,
          borderRadius: "20px", padding: "28px 32px 24px", marginBottom: "22px",
          boxShadow: "0 12px 40px rgba(9,21,55,0.3)", animation: "fadeUp 0.3s ease" }}>

          <div className="sp-hero-inner" style={{ display: "flex",
            justifyContent: "space-between", alignItems: "flex-start",
            gap: "16px", marginBottom: "24px" }}>
            {/* Left */}
            <div>
              <div style={{ fontSize: "11px", fontWeight: "700", color: GOLD,
                textTransform: "uppercase", letterSpacing: "1px", marginBottom: "5px" }}>
                Welcome back
              </div>
              <div style={{ fontSize: "24px", fontWeight: "800", color: "#fff",
                letterSpacing: "-0.5px", marginBottom: "10px" }}>
                {applicant.name}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "14px" }}>
                {applicant.country && (
                  <span style={{ display: "flex", alignItems: "center", gap: "5px",
                    fontSize: "12px", color: "rgba(255,255,255,0.55)", fontWeight: "500" }}>
                    <Icon.Globe style={{ ...sz(12), color: GOLD }} /> {applicant.country}
                  </span>
                )}
                {applicant.course && (
                  <span style={{ display: "flex", alignItems: "center", gap: "5px",
                    fontSize: "12px", color: "rgba(255,255,255,0.55)", fontWeight: "500" }}>
                    <Icon.Book style={{ ...sz(12), color: GOLD }} /> {applicant.course}
                  </span>
                )}
                {applicant.email && (
                  <span style={{ display: "flex", alignItems: "center", gap: "5px",
                    fontSize: "12px", color: "rgba(255,255,255,0.55)", fontWeight: "500" }}>
                    <Icon.Mail style={{ ...sz(12), color: GOLD }} /> {applicant.email}
                  </span>
                )}
                {applicant.phone && (
                  <span style={{ display: "flex", alignItems: "center", gap: "5px",
                    fontSize: "12px", color: "rgba(255,255,255,0.55)", fontWeight: "500" }}>
                    <Icon.Phone style={{ ...sz(12), color: GOLD }} /> {applicant.phone}
                  </span>
                )}
              </div>
            </div>
            {/* Right */}
            <div className="sp-hero-right" style={{ textAlign: "right", flexShrink: 0 }}>
              <div style={{ fontSize: "10px", fontWeight: "700", color: "rgba(255,255,255,0.4)",
                textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "6px" }}>
                Current Stage
              </div>
              <Badge color={currentStage.color} bg={currentStage.bg}>
                {currentStage.label}
              </Badge>
              {visaInfo && (
                <div style={{ marginTop: "8px" }}>
                  <div style={{ fontSize: "10px", fontWeight: "700", color: "rgba(255,255,255,0.4)",
                    textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "5px" }}>
                    Visa Status
                  </div>
                  <Badge color={visaInfo.color} bg={visaInfo.bg}>
                    <Icon.Shield style={{ ...sz(10), color: visaInfo.color }} /> {visaInfo.label}
                  </Badge>
                </div>
              )}
              <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.3)",
                marginTop: "8px" }}>
                Step {Math.max(stageIdx + 1, 1)} of {STAGES.length}
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between",
              fontSize: "11px", color: "rgba(255,255,255,0.4)",
              fontWeight: "600", marginBottom: "8px" }}>
              <span>Application Progress</span>
              <span style={{ color: GOLD }}>{progress}%</span>
            </div>
            <div style={{ height: "6px", background: "rgba(255,255,255,0.1)",
              borderRadius: "3px", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${progress}%`,
                background: `linear-gradient(90deg, ${GOLD}, ${GOLD_LT})`,
                borderRadius: "3px", transition: "width 0.7s cubic-bezier(.4,0,.2,1)" }} />
            </div>
            {/* Stage dots */}
            <div className="sp-stage-dots" style={{ display: "flex",
              justifyContent: "space-between", marginTop: "10px" }}>
              {STAGES.map((s, idx) => (
                <div key={s.key} style={{ display: "flex", flexDirection: "column",
                  alignItems: "center", gap: "4px", flex: 1 }}>
                  <div style={{ width: "7px", height: "7px", borderRadius: "50%",
                    background: idx <= stageIdx ? GOLD : "rgba(255,255,255,0.15)",
                    transition: "background 0.3s" }} />
                  <span style={{ fontSize: "8.5px", textAlign: "center", lineHeight: 1.2,
                    fontWeight: idx === stageIdx ? "700" : "400",
                    color: idx === stageIdx ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.25)" }}>
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── STAT CARDS ─────────────────────────────────────────────────── */}
        <div className="sp-stats-grid" style={{ display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)", gap: "14px", marginBottom: "22px" }}>
          <StatCard
            IconComp={Icon.File}
            label="Documents"
            value={`${docsSubmitted} / ${DOCS_REQUIRED.length}`}
            sub={docsInReview > 0 ? `${docsInReview} in review` : docsMissing > 0 ? `${docsMissing} missing` : "All submitted"}
            color="#16a34a" bg="#dcfce7"
          />
          <StatCard
            IconComp={Icon.Paperclip}
            label="Files Uploaded"
            value={totalFiles}
            sub="across all documents"
            color="#3b82f6" bg="#dbeafe"
          />
          <StatCard
            IconComp={Icon.CreditCard}
            label="Total Paid"
            value={`Rs. ${totalPaid.toLocaleString()}`}
            sub={pendingPay > 0 ? `Rs. ${pendingPay.toLocaleString()} pending` : "No outstanding balance"}
            color="#d97706" bg="#fef3c7"
          />
          <StatCard
            IconComp={Icon.Calendar}
            label="Next Appointment"
            value={nextApt ? fmtDate(nextApt.date) : "None scheduled"}
            sub={nextApt?.type || (nextApt ? nextApt.counselor_name || "" : "Contact your counselor")}
            color="#7c3aed" bg="#ede9fe"
          />
        </div>

        {/* ── MAIN CARD (Tabs) ────────────────────────────────────────────── */}
        <div style={{ background: "#fff", borderRadius: "16px",
          border: `1px solid ${BORDER}`, overflow: "hidden",
          boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>

          {/* Tab bar */}
          <div style={{ display: "flex", borderBottom: `1px solid ${BORDER}`,
            overflowX: "auto", padding: "0 6px",
            scrollbarWidth: "none", msOverflowStyle: "none" }}>
            {TABS.map(({ key, label, I, badge }) => {
              const active = activeTab === key;
              return (
                <button key={key} className={`sp-tab${active ? " sp-tab-active" : ""}`}
                  onClick={() => setActiveTab(key)}
                  style={{ display: "flex", alignItems: "center", gap: "6px",
                    padding: "13px 16px", border: "none", background: "transparent",
                    cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
                    borderBottom: `2px solid ${active ? NAVY : "transparent"}`,
                    color: active ? NAVY : MUTED,
                    fontWeight: active ? "700" : "500",
                    fontSize: "13px", marginBottom: "-1px",
                    flexShrink: 0 }}>
                  <I style={{ ...sz(13), color: active ? NAVY : MUTED }} />
                  {label}
                  {badge && (
                    <span style={{ minWidth: "17px", height: "17px", borderRadius: "20px",
                      background: key === "documents" ? "#fef2f2" : key === "payments" ? "#fef3c7" : "#ede9fe",
                      color: key === "documents" ? "#ef4444" : key === "payments" ? "#d97706" : "#7c3aed",
                      fontSize: "10px", fontWeight: "800", padding: "0 5px",
                      display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab content */}
          <div style={{ padding: "24px 26px", animation: "fadeUp 0.2s ease" }}>

            {/* ── OVERVIEW ───────────────────────────────────────────────── */}
            {activeTab === "overview" && (
              <div className="sp-overview-grid"
                style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "22px" }}>

                {/* Journey timeline */}
                <div>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: NAVY,
                    marginBottom: "18px", display: "flex", alignItems: "center", gap: "7px" }}>
                    <Icon.Plane style={{ ...sz(14), color: GOLD }} /> Your Journey
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                    {STAGES.map((s, idx) => {
                      const done   = idx < stageIdx;
                      const active = idx === stageIdx;
                      return (
                        <div key={s.key} style={{ display: "flex", gap: "12px" }}>
                          {/* Line + dot */}
                          <div style={{ display: "flex", flexDirection: "column",
                            alignItems: "center", flexShrink: 0, width: "28px" }}>
                            <div style={{ width: "28px", height: "28px", borderRadius: "50%",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              background: done ? "#dcfce7" : active ? s.bg : OFF,
                              border: `2px solid ${done ? "#16a34a" : active ? s.color : BORDER}`,
                              zIndex: 1, transition: "all 0.3s" }}>
                              {done
                                ? <Icon.Check style={{ ...sz(13), color: "#16a34a" }} />
                                : <span style={{ fontSize: "10px", fontWeight: "800",
                                    color: active ? s.color : MUTED }}>{idx + 1}</span>
                              }
                            </div>
                            {idx < STAGES.length - 1 && (
                              <div style={{ width: "2px", flex: 1, minHeight: "18px",
                                background: done ? "#86efac" : BORDER, margin: "3px 0" }} />
                            )}
                          </div>
                          {/* Label */}
                          <div style={{ paddingTop: "4px", paddingBottom: idx < STAGES.length - 1 ? "0" : "0",
                            minHeight: "36px" }}>
                            <div style={{ fontSize: "13px",
                              fontWeight: active ? "700" : "500",
                              color: active ? s.color : done ? NAVY : MUTED,
                              transition: "color 0.3s" }}>
                              {s.label}
                            </div>
                            {active && (
                              <div style={{ fontSize: "11px", color: MUTED, marginTop: "1px" }}>
                                Current stage
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right panels */}
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>

                  {/* Doc progress */}
                  <div style={{ background: OFF, borderRadius: "12px", padding: "18px",
                    border: `1px solid ${BORDER}` }}>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: NAVY,
                      marginBottom: "12px", display: "flex", alignItems: "center", gap: "7px" }}>
                      <Icon.File style={{ ...sz(14), color: "#16a34a" }} /> Document Progress
                    </div>
                    <div style={{ fontSize: "26px", fontWeight: "800", color: NAVY,
                      letterSpacing: "-0.5px", marginBottom: "3px" }}>
                      {docPct}%
                    </div>
                    <div style={{ fontSize: "12px", color: MUTED, marginBottom: "10px" }}>
                      {docsSubmitted} submitted · {docsInReview} in review · {docsMissing} missing
                    </div>
                    <div style={{ height: "7px", background: BORDER, borderRadius: "4px", overflow: "hidden" }}>
                      <div style={{ height: "100%",
                        width: `${Math.max(docPct, docsInReview > 0 ? 5 : 0)}%`,
                        background: "linear-gradient(90deg, #16a34a, #4ade80)",
                        borderRadius: "4px", transition: "width 0.6s" }} />
                    </div>
                  </div>

                  {/* Upcoming appointments */}
                  <div style={{ background: OFF, borderRadius: "12px", padding: "18px",
                    border: `1px solid ${BORDER}` }}>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: NAVY,
                      marginBottom: "12px", display: "flex", alignItems: "center", gap: "7px" }}>
                      <Icon.Calendar style={{ ...sz(14), color: "#7c3aed" }} /> Upcoming Appointments
                    </div>
                    {upcomingApts.length === 0 ? (
                      <div style={{ fontSize: "12px", color: MUTED }}>
                        No upcoming appointments — contact your counselor to schedule one.
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        {upcomingApts.slice(0, 3).map((a, i) => (
                          <div key={a.id} style={{ display: "flex", justifyContent: "space-between",
                            alignItems: "center", padding: "9px 0",
                            borderBottom: i < Math.min(upcomingApts.length, 3) - 1 ? `1px solid ${BORDER}` : "none" }}>
                            <div>
                              <div style={{ fontSize: "13px", fontWeight: "600", color: NAVY }}>
                                {a.type || "Appointment"}
                              </div>
                              <div style={{ fontSize: "11px", color: MUTED }}>
                                {a.counselor_name || "Your counselor"}
                                {a.time ? ` · ${a.time}` : ""}
                              </div>
                            </div>
                            <div style={{ textAlign: "right", flexShrink: 0 }}>
                              <div style={{ fontSize: "12px", fontWeight: "700", color: NAVY }}>
                                {fmtDate(a.date)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Counseling sessions (if any) */}
                  {sessions.length > 0 && (
                    <div style={{ background: OFF, borderRadius: "12px", padding: "18px",
                      border: `1px solid ${BORDER}` }}>
                      <div style={{ fontSize: "13px", fontWeight: "700", color: NAVY,
                        marginBottom: "12px", display: "flex", alignItems: "center", gap: "7px" }}>
                        <Icon.Book style={{ ...sz(14), color: "#3b82f6" }} /> Counseling Sessions
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        {sessions.slice(0, 4).map((s, i) => (
                          <div key={s.id} style={{ padding: "8px 0",
                            borderBottom: i < Math.min(sessions.length, 4) - 1 ? `1px solid ${BORDER}` : "none" }}>
                            <div style={{ fontSize: "13px", fontWeight: "600", color: NAVY }}>
                              {s.university || "Session"}
                            </div>
                            <div style={{ fontSize: "11px", color: MUTED, marginTop: "2px",
                              display: "flex", alignItems: "center", gap: "8px" }}>
                              {s.course && <span>{s.course}</span>}
                              {s.intake && <span>{s.intake}{s.year ? ` ${s.year}` : ""}</span>}
                              {s.counseling_complete && (
                                <span style={{ display: "inline-flex", alignItems: "center",
                                  gap: "3px", color: "#16a34a", fontWeight: "600" }}>
                                  <Icon.Check style={{ ...sz(10), color: "#16a34a" }} /> Done
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── DOCUMENTS ──────────────────────────────────────────────── */}
            {activeTab === "documents" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between",
                  alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "10px" }}>
                  <div style={{ fontSize: "15px", fontWeight: "700", color: NAVY }}>Your Documents</div>
                  <div style={{ display: "flex", gap: "14px", fontSize: "12px", color: MUTED,
                    flexWrap: "wrap" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <Icon.Check style={{ ...sz(12), color: "#16a34a" }} />
                      {docsSubmitted} submitted
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <Icon.Clock style={{ ...sz(12), color: "#d97706" }} />
                      {docsInReview} in review
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <Icon.Paperclip style={{ ...sz(12), color: MUTED }} />
                      {totalFiles} files
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div style={{ height: "6px", background: BORDER, borderRadius: "3px",
                  overflow: "hidden", marginBottom: "20px" }}>
                  <div style={{ height: "100%", width: `${docPct}%`,
                    background: "linear-gradient(90deg, #16a34a, #4ade80)",
                    borderRadius: "3px", transition: "width 0.5s" }} />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {DOCS_REQUIRED.map(doc => {
                    const status    = docs[doc.id] || "missing";
                    const files     = docFiles[doc.id] || [];
                    const expanded  = expandedDoc === doc.id;
                    const canUpload = status !== "submitted";

                    return (
                      <div key={doc.id} className="sp-docrow" style={{
                        background: status === "submitted" ? "#f0fdf4" : "#fff",
                        borderRadius: "12px",
                        border: `1px solid ${status === "submitted" ? "#bbf7d0" : status === "missing" && files.length === 0 ? "#fecaca" : BORDER}`,
                        overflow: "hidden",
                      }}>
                        {/* Row header */}
                        <div style={{ display: "flex", alignItems: "center",
                          gap: "12px", padding: "13px 16px" }}>
                          {/* Status icon */}
                          <div style={{ flexShrink: 0, width: "20px",
                            display: "flex", justifyContent: "center" }}>
                            {status === "submitted"
                              ? <Icon.Check style={{ ...sz(16), color: "#16a34a" }} />
                              : status === "draft"
                              ? <Icon.Clock style={{ ...sz(16), color: "#d97706" }} />
                              : status === "not_required"
                              ? <Icon.Minus style={{ ...sz(16), color: MUTED }} />
                              : <Icon.AlertCircle style={{ ...sz(16), color: "#ef4444" }} />}
                          </div>

                          {/* Label + hint */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: "13px", fontWeight: "600", color: NAVY }}>
                              {doc.label}
                            </div>
                            <div style={{ fontSize: "11px", color: MUTED, marginTop: "1px",
                              display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                              <span>{doc.hint}</span>
                              {files.length > 0 && (
                                <span style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                                  <Icon.Paperclip style={{ ...sz(9), color: MUTED }} />
                                  {files.length} file{files.length !== 1 ? "s" : ""}
                                  {" · "}{relTime(files[0]?.created_at)}
                                </span>
                              )}
                            </div>
                          </div>

                          <DocStatusPill status={status} />

                          {/* Action buttons */}
                          {(canUpload || files.length > 0) && (
                            <button onClick={() => setExpandedDoc(expanded ? null : doc.id)}
                              className="sp-btn"
                              style={{ display: "flex", alignItems: "center", gap: "6px",
                                padding: "7px 13px", flexShrink: 0,
                                background: expanded ? NAVY : OFF,
                                border: `1px solid ${expanded ? NAVY : BORDER}`,
                                borderRadius: "8px", cursor: "pointer",
                                fontSize: "12px", fontWeight: "600",
                                color: expanded ? "#fff" : NAVY,
                                fontFamily: "inherit" }}>
                              {canUpload
                                ? <><Icon.Upload style={{ ...sz(12), color: expanded ? "#fff" : NAVY }} />
                                    {expanded ? "Close" : files.length > 0 ? "Add File" : "Upload"}</>
                                : <><Icon.Eye style={{ ...sz(12), color: expanded ? "#fff" : NAVY }} />
                                    {expanded ? "Close" : "View"}</>
                              }
                            </button>
                          )}
                        </div>

                        {/* Expanded section */}
                        {expanded && (
                          <div style={{ padding: "0 16px 16px",
                            borderTop: `1px solid ${BORDER}` }}>
                            <div style={{ paddingTop: "14px",
                              display: "flex", flexDirection: "column", gap: "14px" }}>
                              {/* Upload zone */}
                              {canUpload && (
                                <UploadArea
                                  applicantId={applicant.id}
                                  docId={doc.id}
                                  onDone={handleFileUploaded}
                                />
                              )}
                              {/* File list */}
                              {files.length > 0 && (
                                <div>
                                  <div style={{ fontSize: "11px", fontWeight: "700",
                                    color: MUTED, textTransform: "uppercase",
                                    letterSpacing: "0.4px", marginBottom: "8px" }}>
                                    Uploaded Files
                                  </div>
                                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                    {files.map(f => (
                                      <div key={f.id} className="sp-filerow" style={{
                                        display: "flex", alignItems: "center", gap: "10px",
                                        padding: "10px 12px", background: "#fafbfe",
                                        borderRadius: "8px", border: `1px solid ${BORDER}`,
                                        transition: "background 0.1s",
                                      }}>
                                        <FileTypeIcon name={f.file_name} />
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                          <div style={{ fontSize: "12px", fontWeight: "600",
                                            color: NAVY, overflow: "hidden",
                                            textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                            {f.file_name}
                                          </div>
                                          <div style={{ fontSize: "11px", color: MUTED }}>
                                            {formatBytes(f.file_size)}{f.file_size ? " · " : ""}{relTime(f.created_at)}
                                          </div>
                                        </div>
                                        <button onClick={() => openFile(f)} className="sp-btn"
                                          style={{ display: "flex", alignItems: "center", gap: "5px",
                                            padding: "6px 12px", background: NAVY, border: "none",
                                            borderRadius: "7px", cursor: "pointer",
                                            color: "#fff", fontSize: "11px",
                                            fontWeight: "600", fontFamily: "inherit",
                                            flexShrink: 0 }}>
                                          <Icon.Eye style={{ ...sz(11), color: "#fff" }} /> View
                                        </button>
                                        <a href={f.file_url} download={f.file_name}
                                          target="_blank" rel="noopener noreferrer"
                                          style={{ display: "flex", alignItems: "center",
                                            justifyContent: "center", width: "30px", height: "30px",
                                            background: OFF, border: `1px solid ${BORDER}`,
                                            borderRadius: "7px", flexShrink: 0, color: NAVY,
                                            textDecoration: "none" }}>
                                          <Icon.Download style={{ ...sz(12), color: NAVY }} />
                                        </a>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── PAYMENTS ─────────────────────────────────────────────────── */}
            {activeTab === "payments" && (
              <div>
                <div style={{ fontSize: "15px", fontWeight: "700", color: NAVY,
                  marginBottom: "16px" }}>Payment History</div>

                {/* Summary boxes */}
                <div className="sp-pay-grid" style={{ display: "grid",
                  gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" }}>
                  <div style={{ background: "#f0fdf4", borderRadius: "12px",
                    padding: "18px 20px", border: "1px solid #bbf7d0" }}>
                    <div style={{ fontSize: "11px", fontWeight: "700", color: "#16a34a",
                      textTransform: "uppercase", letterSpacing: "0.3px", marginBottom: "6px",
                      display: "flex", alignItems: "center", gap: "5px" }}>
                      <Icon.Check style={{ ...sz(11), color: "#16a34a" }} /> Total Paid
                    </div>
                    <div style={{ fontSize: "24px", fontWeight: "800", color: NAVY,
                      letterSpacing: "-0.5px" }}>
                      Rs. {totalPaid.toLocaleString()}
                    </div>
                  </div>
                  <div style={{ background: pendingPay > 0 ? "#fef3c7" : "#f0fdf4",
                    borderRadius: "12px", padding: "18px 20px",
                    border: `1px solid ${pendingPay > 0 ? "#fcd34d" : "#bbf7d0"}` }}>
                    <div style={{ fontSize: "11px", fontWeight: "700",
                      color: pendingPay > 0 ? "#d97706" : "#16a34a",
                      textTransform: "uppercase", letterSpacing: "0.3px", marginBottom: "6px",
                      display: "flex", alignItems: "center", gap: "5px" }}>
                      {pendingPay > 0
                        ? <><Icon.Clock style={{ ...sz(11), color: "#d97706" }} /> Pending</>
                        : <><Icon.Check style={{ ...sz(11), color: "#16a34a" }} /> Outstanding</>
                      }
                    </div>
                    <div style={{ fontSize: "24px", fontWeight: "800", color: NAVY,
                      letterSpacing: "-0.5px" }}>
                      {pendingPay > 0 ? `Rs. ${pendingPay.toLocaleString()}` : "All clear"}
                    </div>
                  </div>
                </div>

                {payments.length === 0 ? (
                  <EmptyState icon={Icon.CreditCard}
                    title="No payment records"
                    body="Your payment history will appear here once your counselor adds records." />
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {payments.map(p => (
                      <div key={p.id} style={{ display: "flex", justifyContent: "space-between",
                        alignItems: "center", padding: "14px 16px", background: "#fff",
                        borderRadius: "12px", border: `1px solid ${BORDER}`,
                        gap: "12px", flexWrap: "wrap" }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: "13px", fontWeight: "600", color: NAVY }}>
                            {p.description || p.type || "Payment"}
                          </div>
                          <div style={{ fontSize: "11px", color: MUTED, marginTop: "2px",
                            display: "flex", alignItems: "center", gap: "4px" }}>
                            <Icon.Calendar style={{ ...sz(10), color: MUTED }} />
                            {fmtDate(p.date)}
                            {p.receipt_no && <span> · Receipt #{p.receipt_no}</span>}
                          </div>
                        </div>
                        <div style={{ textAlign: "right", flexShrink: 0 }}>
                          <div style={{ fontSize: "17px", fontWeight: "800",
                            color: p.status === "paid" ? "#16a34a" : "#d97706",
                            letterSpacing: "-0.3px" }}>
                            Rs. {Number(p.amount).toLocaleString()}
                          </div>
                          <Badge
                            color={p.status === "paid" ? "#16a34a" : "#d97706"}
                            bg={p.status === "paid" ? "#dcfce7" : "#fef3c7"}>
                            {p.status === "paid" ? "Paid" : "Pending"}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── APPOINTMENTS ─────────────────────────────────────────────── */}
            {activeTab === "appointments" && (
              <div>
                <div style={{ fontSize: "15px", fontWeight: "700", color: NAVY,
                  marginBottom: "16px" }}>Your Appointments</div>

                {appointments.length === 0 ? (
                  <EmptyState icon={Icon.Calendar}
                    title="No appointments yet"
                    body="Contact your counselor to schedule a session. Upcoming and past appointments will show here." />
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {/* Upcoming */}
                    {upcomingApts.length > 0 && (
                      <>
                        <div style={{ fontSize: "11px", fontWeight: "700", color: MUTED,
                          textTransform: "uppercase", letterSpacing: "0.4px",
                          marginBottom: "4px" }}>Upcoming</div>
                        {upcomingApts.map(a => (
                          <div key={a.id} style={{ display: "flex", gap: "14px",
                            padding: "14px 16px", background: "#fff",
                            borderRadius: "12px", border: "1px solid #c7d2fe",
                            alignItems: "center" }}>
                            <div style={{ width: "46px", height: "46px", borderRadius: "10px",
                              background: "#ede9fe", display: "flex", flexDirection: "column",
                              alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                              <div style={{ fontSize: "16px", fontWeight: "800",
                                color: "#7c3aed", lineHeight: 1 }}>
                                {new Date(a.date).getDate()}
                              </div>
                              <div style={{ fontSize: "9px", fontWeight: "700",
                                color: "#7c3aed", textTransform: "uppercase" }}>
                                {new Date(a.date).toLocaleDateString("en-NP", { month: "short" })}
                              </div>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: "14px", fontWeight: "700", color: NAVY }}>
                                {a.type || "Appointment"}
                              </div>
                              <div style={{ fontSize: "12px", color: MUTED, marginTop: "2px" }}>
                                {a.counselor_name ? `With ${a.counselor_name}` : ""}
                                {a.time ? (a.counselor_name ? ` · ${a.time}` : a.time) : ""}
                              </div>
                            </div>
                            <Badge color="#7c3aed" bg="#ede9fe">Upcoming</Badge>
                          </div>
                        ))}
                      </>
                    )}

                    {/* Past */}
                    {pastApts.length > 0 && (
                      <>
                        <div style={{ fontSize: "11px", fontWeight: "700", color: MUTED,
                          textTransform: "uppercase", letterSpacing: "0.4px",
                          marginTop: upcomingApts.length > 0 ? "12px" : 0,
                          marginBottom: "4px" }}>Past</div>
                        {pastApts.slice().reverse().map(a => (
                          <div key={a.id} style={{ display: "flex", gap: "14px",
                            padding: "14px 16px", background: OFF,
                            borderRadius: "12px", border: `1px solid ${BORDER}`,
                            alignItems: "center", opacity: 0.72 }}>
                            <div style={{ width: "46px", height: "46px", borderRadius: "10px",
                              background: BORDER, display: "flex", flexDirection: "column",
                              alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                              <div style={{ fontSize: "16px", fontWeight: "800",
                                color: MUTED, lineHeight: 1 }}>
                                {new Date(a.date).getDate()}
                              </div>
                              <div style={{ fontSize: "9px", fontWeight: "700",
                                color: MUTED, textTransform: "uppercase" }}>
                                {new Date(a.date).toLocaleDateString("en-NP", { month: "short" })}
                              </div>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: "13px", fontWeight: "600", color: NAVY }}>
                                {a.type || "Appointment"}
                              </div>
                              <div style={{ fontSize: "12px", color: MUTED, marginTop: "2px" }}>
                                {a.counselor_name ? `With ${a.counselor_name}` : ""}
                                {a.time ? (a.counselor_name ? ` · ${a.time}` : a.time) : ""}
                              </div>
                            </div>
                            <Badge color={MUTED} bg={OFF}>Completed</Badge>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ── NOTES ────────────────────────────────────────────────────── */}
            {activeTab === "notes" && (
              <div>
                <div style={{ fontSize: "15px", fontWeight: "700", color: NAVY,
                  marginBottom: "16px" }}>Notes from Your Counselor</div>
                {notes.length === 0 ? (
                  <EmptyState icon={Icon.Book}
                    title="No notes yet"
                    body="Your counselor's notes and updates will appear here. Check back after your next session." />
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {notes.map(n => (
                      <div key={n.id} style={{ padding: "16px 18px", background: "#fefce8",
                        borderRadius: "12px", border: "1px solid #fef08a" }}>
                        <div style={{ fontSize: "14px", color: "#78350f",
                          lineHeight: 1.65, whiteSpace: "pre-wrap" }}>
                          {n.content}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px",
                          fontSize: "11px", color: "#a16207", marginTop: "10px",
                          borderTop: "1px solid #fef08a", paddingTop: "8px" }}>
                          <Icon.User style={{ ...sz(11), color: "#a16207" }} />
                          <span>{n.author_name || "Counselor"}</span>
                          <span style={{ color: "#d4b89a" }}>·</span>
                          <span>{relTime(n.created_at)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        </div>

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: "28px", fontSize: "11.5px",
          color: MUTED, display: "flex", alignItems: "center",
          justifyContent: "center", gap: "6px" }}>
          <Icon.Shield style={{ ...sz(12), color: MUTED }} />
          Global Pathway CRM · Student Portal · Need help? Contact your counselor
        </div>
      </div>
    </div>
  );
}