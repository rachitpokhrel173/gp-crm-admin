import { useState, useEffect, useCallback, useRef } from "react";
import {
  User, Phone, Mail, MapPin, Calendar, Edit2, Trash2, X, Check,
  ChevronRight, Upload, Eye, Download, FileText, Image, File,
  AlertCircle, Clock, Minus, Plus, CheckSquare, Square, Loader,
  CreditCard, Briefcase, Plane, List, StickyNote, GraduationCap,
  ClipboardList, ShieldCheck, RefreshCw, ArrowLeft, ArrowRight,
  AlertTriangle, XCircle, CheckCircle, Info, Paperclip, Search,
  ChevronDown, ChevronUp, UserCheck, Star, Filter, MoreHorizontal,
} from "lucide-react";
import {
  C, STAGES, COUNTRIES, PRIORITIES, SOURCES,
  VISA_STATUSES, DOCS_REQUIRED, PERMISSIONS,
} from "./constants";
import { supabase } from "./supabase";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const PER_PAGE = 25;
const STORAGE_BUCKET = "applicant-documents";

const APP_STATUSES = [
  { key: "",                    label: "— Not Set —" },
  { key: "applied",             label: "Applied",              color: "#3b82f6", bg: "#dbeafe" },
  { key: "under_review",        label: "Under Review",         color: "#8b5cf6", bg: "#ede9fe" },
  { key: "conditional_offer",   label: "Conditional Offer",    color: "#d97706", bg: "#fef3c7" },
  { key: "unconditional_offer", label: "Unconditional Offer",  color: "#16a34a", bg: "#dcfce7" },
  { key: "enrolled",            label: "Enrolled",             color: "#7c3aed", bg: "#ede9fe" },
  { key: "rejected",            label: "Rejected",             color: "#ef4444", bg: "#fef2f2" },
];

const INTAKES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];
const YEARS = ["2024","2025","2026","2027","2028","2029","2030"];

const DOC_STATUS_OPTS = [
  { key: "missing",      label: "Missing",    color: "#ef4444", bg: "#fef2f2" },
  { key: "draft",        label: "In Review",  color: "#d97706", bg: "#fef3c7" },
  { key: "submitted",    label: "Submitted",  color: "#16a34a", bg: "#dcfce7" },
  { key: "not_required", label: "N/A",        color: "#94a3b8", bg: "#f1f5f9" },
];

// ─── STYLES ───────────────────────────────────────────────────────────────────

const inputStyle = {
  width: "100%", padding: "9px 12px", border: `1.5px solid ${C.border}`,
  borderRadius: "8px", fontSize: "13px", fontFamily: "'Plus Jakarta Sans', sans-serif",
  color: C.navy, outline: "none", boxSizing: "border-box", background: "#fff",
};
const selectStyle = { ...inputStyle };
const btnBase = {
  padding: "9px 18px", border: "none", borderRadius: "8px", cursor: "pointer",
  fontSize: "13px", fontWeight: "700", fontFamily: "'Plus Jakarta Sans', sans-serif",
  display: "inline-flex", alignItems: "center", gap: "6px",
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────

// ─── PRINT RECEIPT ────────────────────────────────────────────────────────────

const fmtDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
};
const fmt = (n) => `NPR ${Number(n || 0).toLocaleString()}`;

function printReceipt(p) {
  const w = window.open("", "_blank", "width=520,height=700");
  w.document.write(`<!DOCTYPE html><html><head>
    <title>Receipt ${p.receipt_no || ""}</title>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Plus Jakarta Sans',sans-serif;background:#fff;padding:36px;color:#0d1f4e}
      .logo{text-align:center;font-size:22px;font-weight:800;margin-bottom:2px}
      .logo span{color:#d4a017}
      .sub{text-align:center;font-size:12px;color:#64748b;margin-bottom:6px}
      .badge{text-align:center;font-size:10px;font-weight:700;letter-spacing:1px;background:#f7f8fc;padding:5px 0;border-radius:6px;margin-bottom:20px;text-transform:uppercase}
      .rcpno{text-align:center;font-size:12px;color:#64748b;margin-bottom:18px}
      .row{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px dashed #e2e8f0;font-size:13px}
      .row .lbl{color:#64748b}
      .total{display:flex;justify-content:space-between;padding:14px 0 0;font-size:17px;font-weight:800;border-top:2px solid #0d1f4e;margin-top:4px}
      .total .amt{color:#16a34a}
      .footer{text-align:center;margin-top:28px;font-size:11px;color:#94a3b8;line-height:1.9}
      .status{display:inline-block;font-size:11px;font-weight:700;padding:2px 10px;border-radius:20px;
        background:${p.status === "paid" ? "#dcfce7" : p.status === "partial" ? "#fef3c7" : "#fef2f2"};
        color:${p.status === "paid" ? "#16a34a" : p.status === "partial" ? "#d97706" : "#dc2626"}}
      @media print{body{padding:24px}}
    </style>
  </head><body>
    <div class="logo">Global <span>Pathway</span> CRM</div>
    <div class="sub">Educational Consultancy · Nepal</div>
    <div class="badge">Official Payment Receipt</div>
    <div class="rcpno">Receipt # <strong>${p.receipt_no || "—"}</strong></div>
    <div class="row"><span class="lbl">Date</span><span>${fmtDate(p.date)}</span></div>
    <div class="row"><span class="lbl">Student / Client</span><span><strong>${p.student || "—"}</strong></span></div>
    <div class="row"><span class="lbl">Payment Type</span><span>${p.type || "—"}</span></div>
    <div class="row"><span class="lbl">Payment Mode</span><span>${p.method || "—"}</span></div>
    <div class="row"><span class="lbl">Amount Due</span><span>${fmt(p.amount_due)}</span></div>
    <div class="row"><span class="lbl">Status</span><span class="status">${(p.status || "pending").toUpperCase()}</span></div>
    ${p.notes ? `<div class="row"><span class="lbl">Remarks</span><span>${p.notes}</span></div>` : ""}
    <div class="total"><span>Amount Paid</span><span class="amt">${fmt(p.amount)}</span></div>
    <div class="footer">
      Thank you for choosing Global Pathway<br>
      crm.gpnepal@gmail.com<br><br>
      This is a computer-generated receipt. Contact admin for corrections.
    </div>
    <script>window.onload=()=>{window.print();window.close();}<\/script>
  </body></html>`);
  w.document.close();
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function Badge({ color, bg, children, style = {} }) {
  return (
    <span style={{ fontSize: "11px", fontWeight: "600", color, background: bg,
      padding: "3px 9px", borderRadius: "20px", whiteSpace: "nowrap", ...style }}>
      {children}
    </span>
  );
}

function FormField({ label, children, half }) {
  return (
    <div style={{ marginBottom: "14px", gridColumn: half ? undefined : "1 / -1" }}>
      <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: C.navy,
        marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.3px" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function initials(name = "") {
  return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

function relTime(iso) {
  if (!iso) return "—";
  const d = Date.now() - new Date(iso).getTime();
  const m = Math.floor(d / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-NP", { month: "short", day: "numeric" });
}

function formatBytes(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileTypeIcon({ name = "", size = 16 }) {
  const ext = name.split(".").pop().toLowerCase();
  if (["jpg","jpeg","png","gif","webp","heic"].includes(ext))
    return <Image size={size} color="#8b5cf6" />;
  if (ext === "pdf")
    return <FileText size={size} color="#ef4444" />;
  if (["doc","docx"].includes(ext))
    return <FileText size={size} color="#3b82f6" />;
  if (["xls","xlsx"].includes(ext))
    return <FileText size={size} color="#16a34a" />;
  return <File size={size} color={C.muted} />;
}

function DocStatusIcon({ status, size = 14 }) {
  if (status === "submitted")    return <CheckCircle size={size} color="#16a34a" />;
  if (status === "draft")        return <Clock size={size} color="#d97706" />;
  if (status === "not_required") return <Minus size={size} color="#94a3b8" />;
  return <XCircle size={size} color="#ef4444" />;
}

function Spin({ size = 16 }) {
  return (
    <RefreshCw size={size} color={C.muted}
      style={{ animation: "spin 1s linear infinite", display: "inline-block" }} />
  );
}

// ─── DOCUMENT VIEWER MODAL ────────────────────────────────────────────────────

function DocumentViewer({ url, name, onClose }) {
  const ext = (name || "").split(".").pop().toLowerCase();
  const isImage = ["jpg","jpeg","png","gif","webp"].includes(ext);
  const isPdf = ext === "pdf";

  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        zIndex: 2000, padding: "20px",
      }}
    >
      <div style={{
        width: "100%", maxWidth: "1000px", display: "flex", justifyContent: "space-between",
        alignItems: "center", marginBottom: "12px",
      }}>
        <div style={{ color: "#fff", fontSize: "14px", fontWeight: "600",
          fontFamily: "'Plus Jakarta Sans', sans-serif", display: "flex", alignItems: "center", gap: "8px" }}>
          <FileTypeIcon name={name} size={16} />
          {name}
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <a
            href={url} target="_blank" rel="noopener noreferrer" download={name}
            style={{ ...btnBase, background: C.gold, color: C.navy, padding: "8px 14px",
              fontSize: "12px", textDecoration: "none" }}
          >
            <Download size={14} /> Download
          </a>
          <button onClick={onClose} style={{ ...btnBase, background: "rgba(255,255,255,0.12)",
            color: "#fff", padding: "8px 14px" }}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div style={{ width: "100%", maxWidth: "1000px", maxHeight: "80vh",
        borderRadius: "12px", overflow: "hidden", background: "#fff" }}>
        {isImage ? (
          <img src={url} alt={name} style={{ width: "100%", height: "100%",
            objectFit: "contain", maxHeight: "80vh" }} />
        ) : isPdf ? (
          <iframe src={url} title={name} style={{ width: "100%", height: "80vh", border: "none" }} />
        ) : (
          <div style={{ padding: "48px", textAlign: "center" }}>
            <File size={48} color={C.border} style={{ marginBottom: "16px" }} />
            <div style={{ fontSize: "16px", fontWeight: "600", color: C.navy, marginBottom: "8px" }}>{name}</div>
            <div style={{ fontSize: "13px", color: C.muted, marginBottom: "24px" }}>
              This file type cannot be previewed in the browser.
            </div>
            <a href={url} download={name} target="_blank" rel="noopener noreferrer"
              style={{ ...btnBase, background: C.navy, color: "#fff", textDecoration: "none" }}>
              <Download size={14} /> Download File
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── DOCUMENT UPLOAD AREA ─────────────────────────────────────────────────────

function DocUploadArea({ applicantId, docId, onUploadDone }) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef();

  async function uploadFile(file) {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { setError("File too large (max 20MB)"); return; }
    setUploading(true);
    setError("");
    try {
      const safeName = `${applicantId}/${docId}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: upErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(safeName, file, { upsert: false, contentType: file.type });
      if (upErr) throw upErr;

      const { data: { publicUrl } } = supabase.storage
        .from(STORAGE_BUCKET).getPublicUrl(safeName);

      const { data, error: dbErr } = await supabase
        .from("applicant_document_files")
        .insert({
          applicant_id: applicantId, doc_id: docId,
          file_name: file.name, file_path: safeName,
          file_url: publicUrl, file_size: file.size, file_type: file.type,
        }).select().single();
      if (dbErr) throw dbErr;

      const { data: existing } = await supabase
        .from("applicant_documents").select("status")
        .eq("applicant_id", applicantId).eq("doc_id", docId).single();
      if (!existing || existing.status === "missing") {
        await supabase.from("applicant_documents").upsert(
          { applicant_id: applicantId, doc_id: docId, status: "draft" },
          { onConflict: "applicant_id,doc_id" }
        );
      }
      onUploadDone && onUploadDone(data);
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); uploadFile(e.dataTransfer.files[0]); }}
        onClick={() => !uploading && fileRef.current?.click()}
        style={{
          border: `2px dashed ${dragging ? C.navy : C.border}`,
          borderRadius: "10px", padding: "16px", textAlign: "center",
          cursor: uploading ? "not-allowed" : "pointer",
          background: dragging ? `${C.navy}08` : "#fafafa",
          transition: "all 0.15s", marginBottom: "6px",
        }}
      >
        <input ref={fileRef} type="file" style={{ display: "none" }}
          onChange={e => uploadFile(e.target.files[0])}
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" disabled={uploading} />
        {uploading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center",
            gap: "8px", fontSize: "13px", color: C.muted }}>
            <Spin size={14} /> Uploading…
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
            <Upload size={20} color={dragging ? C.navy : C.muted} />
            <div style={{ fontSize: "12px", fontWeight: "600", color: C.navy }}>
              Drop file or click to upload
            </div>
            <div style={{ fontSize: "11px", color: C.muted }}>PDF, JPG, PNG, DOC, XLS — max 20MB</div>
          </div>
        )}
      </div>
      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "5px",
          fontSize: "11px", color: C.danger, marginBottom: "4px" }}>
          <AlertTriangle size={12} /> {error}
        </div>
      )}
    </div>
  );
}

// ─── ADD / EDIT FORM ──────────────────────────────────────────────────────────

function ApplicantForm({ initial, onSave, onClose, saving }) {
  const [form, setForm] = useState(
    initial || {
      name: "", phone: "", email: "", country: "Australia", course: "",
      stage: "lead", priority: "none", source: "Walk-in", visa_status: "", notes: "",
    }
  );
  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form); }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
        <FormField label="Full Name *" half>
          <input required style={inputStyle} value={form.name} onChange={e => set("name", e.target.value)} />
        </FormField>
        <FormField label="Phone" half>
          <input style={inputStyle} value={form.phone}
            onChange={e => set("phone", e.target.value)} placeholder="98XXXXXXXX" />
        </FormField>
        <FormField label="Email" half>
          <input type="email" style={inputStyle} value={form.email}
            onChange={e => set("email", e.target.value)} placeholder="student@email.com" />
          {!initial?.id && form.email && (
            <div style={{ display: "flex", alignItems: "center", gap: "5px",
              fontSize: "11px", color: "#16a34a", marginTop: "4px" }}>
              <CheckCircle size={11} /> Portal account will be created with this email
            </div>
          )}
        </FormField>
        <FormField label="Destination Country" half>
          <select style={selectStyle} value={form.country} onChange={e => set("country", e.target.value)}>
            {COUNTRIES.map(c => <option key={c.key} value={c.key}>{c.flag} {c.key}</option>)}
          </select>
        </FormField>
        <FormField label="Course / Program" half>
          <input style={inputStyle} value={form.course} onChange={e => set("course", e.target.value)} />
        </FormField>
        <FormField label="Stage" half>
          <select style={selectStyle} value={form.stage} onChange={e => set("stage", e.target.value)}>
            {STAGES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </FormField>
        <FormField label="Priority" half>
          <select style={selectStyle} value={form.priority} onChange={e => set("priority", e.target.value)}>
            {PRIORITIES.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </FormField>
        <FormField label="Lead Source" half>
          <select style={selectStyle} value={form.source} onChange={e => set("source", e.target.value)}>
            {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </FormField>
        <FormField label="Visa Status" half>
          <select style={selectStyle} value={form.visa_status} onChange={e => set("visa_status", e.target.value)}>
            {VISA_STATUSES.map(v => <option key={v.key} value={v.key}>{v.label}</option>)}
          </select>
        </FormField>
        <FormField label="Notes">
          <textarea style={{ ...inputStyle, minHeight: "70px", resize: "vertical" }}
            value={form.notes} onChange={e => set("notes", e.target.value)} />
        </FormField>
      </div>

      {!initial?.id && form.email && form.phone && (
        <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px",
          padding: "12px 14px", marginBottom: "14px", fontSize: "12px", color: "#15803d",
          display: "flex", alignItems: "flex-start", gap: "8px" }}>
          <GraduationCap size={14} style={{ flexShrink: 0, marginTop: "1px" }} />
          <div>
            <strong>Student portal login will be auto-created</strong><br />
            Email: <strong>{form.email}</strong> · Password: <strong>{form.phone}</strong>
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
        <button type="button" onClick={onClose}
          style={{ ...btnBase, background: "transparent", border: `1.5px solid ${C.border}`, color: C.navy }}>
          <X size={14} /> Cancel
        </button>
        <button type="submit" disabled={saving}
          style={{ ...btnBase, background: C.navy, color: "#fff", opacity: saving ? 0.7 : 1 }}>
          {saving ? <><Spin size={14} /> Saving…</> : <><Check size={14} /> {initial?.id ? "Update" : "Add Applicant"}</>}
        </button>
      </div>
    </form>
  );
}

// ─── TABS CONFIG ──────────────────────────────────────────────────────────────

const TABS = [
  { key: "counselor",   Icon: Briefcase,    label: "Counselor"   },
  { key: "documents",   Icon: FileText,     label: "Documents"   },
  { key: "application", Icon: ClipboardList,label: "Application" },
  { key: "visa",        Icon: Plane,        label: "Visa"        },
  { key: "tasks",       Icon: CheckSquare,  label: "Tasks"       },
  { key: "payments",    Icon: CreditCard,   label: "Payments"    },
];

// ─── STUDENT PROFILE MODAL ────────────────────────────────────────────────────

function StudentProfileModal({ applicant, onClose, onEdit, canEdit, canDelete, onDelete, onStageChange, currentUser }) {
  const [activeTab, setActiveTab]       = useState("counselor");
  const [sessions, setSessions]         = useState([]);
  const [notes, setNotes]               = useState([]);
  const [docs, setDocs]                 = useState({});
  const [docFiles, setDocFiles]         = useState({});
  const [expandedDoc, setExpandedDoc]   = useState(null);
  const [viewerFile, setViewerFile]     = useState(null);
  const [tasks, setTasks]               = useState([]);
  const [payments, setPayments]         = useState([]);
  const [appStatus, setAppStatus]       = useState(applicant.app_status || "");
  const [visaStatus, setVisaStatus]     = useState(applicant.visa_status || "");
  const [visaNotes, setVisaNotes]       = useState(applicant.visa_notes || "");
  const [visaAptDate, setVisaAptDate]   = useState(applicant.visa_apt_date || "");
  const [newNote, setNewNote]           = useState("");
  const [sessionForm, setSessionForm]   = useState({ university: "", course: "", intake: "", year: "", counseling_complete: false });
  const [newTask, setNewTask]           = useState({ title: "", due_date: "", priority: "warm" });
  const [saving, setSaving]             = useState({});
  const [deletingFile, setDeletingFile] = useState(null);
  const [loading, setLoading]           = useState(true);
  const [showPayForm, setShowPayForm]   = useState(false);
  const [payForm, setPayForm]           = useState({
    type: "Counseling Fee", amount_due: "", amount: "",
    status: "paid", date: new Date().toISOString().split("T")[0],
    method: "Cash", notes: "",
  });
  // DB stores: "paid", "pending", "partial" — "due" is display-only

  const stageIdx   = STAGES.findIndex(s => s.key === applicant.stage);
  const countryObj = COUNTRIES.find(c => c.key === applicant.country);

  // ── Load ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    async function load() {
      setLoading(true);
      const id = applicant.id;
      const applicantName = applicant.name || "";

      try {
        // ── FIXED: payments query uses applicant_id OR student_name fallback ──
        let paymentsQuery;
        if (applicantName) {
          // Match by applicant_id (linked) OR by student_name (legacy unlinked records)
          paymentsQuery = supabase
            .from("payments")
            .select("*")
            .or(`applicant_id.eq.${id},student.ilike.${applicantName}`)
            .order("date", { ascending: false });
        } else {
          paymentsQuery = supabase
            .from("payments")
            .select("*")
            .eq("applicant_id", id)
            .order("date", { ascending: false });
        }
        // ──────────────────────────────────────────────────────────────────────

        const [
          { data: sess }, { data: nts }, { data: docRows },
          { data: fileRows }, { data: tsk }, { data: pays },
        ] = await Promise.all([
          supabase.from("counseling_sessions").select("*").eq("applicant_id", id).order("created_at", { ascending: false }),
          supabase.from("applicant_notes").select("*").eq("applicant_id", id).order("created_at", { ascending: false }),
          supabase.from("applicant_documents").select("*").eq("applicant_id", id),
          supabase.from("applicant_document_files").select("*").eq("applicant_id", id).order("created_at", { ascending: false }),
          supabase.from("tasks").select("*").eq("applicant_id", id).order("due_date"),
          paymentsQuery,
        ]);

        setSessions(sess || []);
        setNotes(nts || []);
        const docMap = {};
        (docRows || []).forEach(r => { docMap[r.doc_id] = r.status; });
        setDocs(docMap);
        const fMap = {};
        (fileRows || []).forEach(r => {
          if (!fMap[r.doc_id]) fMap[r.doc_id] = [];
          fMap[r.doc_id].push(r);
        });
        setDocFiles(fMap);
        setTasks(tsk || []);
        setPayments(pays || []);

        // ── Auto-backfill applicant_id on unlinked payments ──────────────────
        if (pays && pays.length > 0) {
          const unlinked = pays.filter(p => !p.applicant_id);
          if (unlinked.length > 0) {
            // Silently backfill in background
            Promise.all(
              unlinked.map(p =>
                supabase.from("payments").update({ applicant_id: id }).eq("id", p.id)
              )
            ).catch(() => {}); // non-blocking, ignore errors
          }
        }
        // ──────────────────────────────────────────────────────────────────────

      } catch (err) {
        console.error("Profile load error:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [applicant.id, applicant.name]);

  function setSav(key, val) { setSaving(s => ({ ...s, [key]: val })); }

  // ── Notes ─────────────────────────────────────────────────────────────────
  async function addNote() {
    if (!newNote.trim()) return;
    setSav("note", true);
    const { data, error } = await supabase.from("applicant_notes").insert({
      applicant_id: applicant.id, content: newNote.trim(),
      author_name: currentUser?.name || "Staff",
    }).select().single();
    if (!error && data) { setNotes(n => [data, ...n]); setNewNote(""); }
    setSav("note", false);
  }

  async function deleteNote(id) {
    await supabase.from("applicant_notes").delete().eq("id", id);
    setNotes(n => n.filter(x => x.id !== id));
  }

  // ── Sessions ──────────────────────────────────────────────────────────────
  async function saveSession() {
    if (!sessionForm.university || !sessionForm.course) return;
    setSav("session", true);
    const { data, error } = await supabase.from("counseling_sessions").insert({
      applicant_id: applicant.id, ...sessionForm,
    }).select().single();
    if (!error && data) {
      setSessions(s => [data, ...s]);
      setSessionForm({ university: "", course: "", intake: "", year: "", counseling_complete: false });
    }
    setSav("session", false);
  }

  async function deleteSession(id) {
    await supabase.from("counseling_sessions").delete().eq("id", id);
    setSessions(s => s.filter(x => x.id !== id));
  }

  // ── Docs ──────────────────────────────────────────────────────────────────
  async function setDocStatus(docId, status) {
    setSav(`doc_${docId}`, true);
    const existing = docs[docId];
    if (existing !== undefined) {
      await supabase.from("applicant_documents").update({ status })
        .eq("applicant_id", applicant.id).eq("doc_id", docId);
    } else {
      await supabase.from("applicant_documents").insert({ applicant_id: applicant.id, doc_id: docId, status });
    }
    setDocs(d => ({ ...d, [docId]: status }));
    setSav(`doc_${docId}`, false);
  }

  function handleFileUploaded(fileRow) {
    setDocFiles(f => {
      const existing = f[fileRow.doc_id] || [];
      return { ...f, [fileRow.doc_id]: [fileRow, ...existing] };
    });
    if (!docs[fileRow.doc_id] || docs[fileRow.doc_id] === "missing") {
      setDocs(d => ({ ...d, [fileRow.doc_id]: "draft" }));
    }
  }

  async function deleteFile(fileRow) {
    if (!window.confirm(`Delete "${fileRow.file_name}"?`)) return;
    setDeletingFile(fileRow.id);
    try {
      await supabase.storage.from(STORAGE_BUCKET).remove([fileRow.file_path]);
      await supabase.from("applicant_document_files").delete().eq("id", fileRow.id);
      setDocFiles(f => ({ ...f, [fileRow.doc_id]: (f[fileRow.doc_id] || []).filter(x => x.id !== fileRow.id) }));
    } catch (err) {
      console.error("Delete file error:", err);
    } finally {
      setDeletingFile(null);
    }
  }

  async function openFile(fileRow) {
    const { data } = await supabase.storage.from(STORAGE_BUCKET).createSignedUrl(fileRow.file_path, 3600);
    setViewerFile({ url: data?.signedUrl || fileRow.file_url, name: fileRow.file_name });
  }

  // ── App status ────────────────────────────────────────────────────────────
  async function saveAppStatus(val) {
    setSav("appStatus", true);
    setAppStatus(val);
    await supabase.from("applicants").update({ app_status: val, updated_at: new Date().toISOString() }).eq("id", applicant.id);
    onStageChange && onStageChange(applicant.id, { app_status: val });
    setSav("appStatus", false);
  }

  // ── Visa ──────────────────────────────────────────────────────────────────
  async function saveVisa() {
    setSav("visa", true);
    await supabase.from("applicants").update({
      visa_status: visaStatus, visa_notes: visaNotes,
      visa_apt_date: visaAptDate || null, updated_at: new Date().toISOString(),
    }).eq("id", applicant.id);
    onStageChange && onStageChange(applicant.id, { visa_status: visaStatus });
    setSav("visa", false);
  }

  // ── Tasks ─────────────────────────────────────────────────────────────────
  async function addTask() {
    if (!newTask.title.trim()) return;
    setSav("task", true);
    const { data, error } = await supabase.from("tasks").insert({
      applicant_id: applicant.id, title: newTask.title.trim(),
      due_date: newTask.due_date || null, priority: newTask.priority, status: "pending",
    }).select().single();
    if (!error && data) { setTasks(t => [...t, data]); setNewTask({ title: "", due_date: "", priority: "warm" }); }
    setSav("task", false);
  }

  async function toggleTask(id, currentStatus) {
    const next = currentStatus === "done" ? "pending" : "done";
    await supabase.from("tasks").update({ status: next }).eq("id", id);
    setTasks(t => t.map(x => x.id === id ? { ...x, status: next } : x));
  }

  async function deleteTask(id) {
    await supabase.from("tasks").delete().eq("id", id);
    setTasks(t => t.filter(x => x.id !== id));
  }

  // ── Log Payment ───────────────────────────────────────────────────────────
  async function logPayment(e) {
    e.preventDefault();
    setSav("pay", true);
    try {
      const newReceipt = "RCP-" + Date.now().toString().slice(-6);
      const record = {
        applicant_id: applicant.id,
        student: applicant.name,
        type: payForm.type,
        amount_due: Number(payForm.amount_due) || 0,
        amount: Number(payForm.amount) || 0,
        status: payForm.status,
        date: payForm.date,
        method: payForm.method,
        notes: payForm.notes,
        receipt_no: newReceipt,
      };
      const { data, error } = await supabase
        .from("payments").insert([record]).select().single();
      if (error) throw error;
      setPayments(prev => [data, ...prev]);
      setShowPayForm(false);
      setPayForm({
        type: "Counseling Fee", amount_due: "", amount: "",
        status: "paid", date: new Date().toISOString().split("T")[0],
        method: "Cash", notes: "",
      });
    } catch (err) {
      alert("Failed to log payment: " + err.message);
    } finally {
      setSav("pay", false);
    }
  }

  async function deletePayment(id) {
    if (!window.confirm("Delete this payment record?")) return;
    const { error } = await supabase.from("payments").delete().eq("id", id);
    if (!error) setPayments(prev => prev.filter(p => p.id !== id));
  }

  async function changeStage(stageKey) {
    await supabase.from("applicants").update({ stage: stageKey, updated_at: new Date().toISOString() }).eq("id", applicant.id);
    onStageChange && onStageChange(applicant.id, { stage: stageKey });
    applicant.stage = stageKey;
  }

  // ── Computed ──────────────────────────────────────────────────────────────
  const docsSubmitted  = DOCS_REQUIRED.filter(d => docs[d.id] === "submitted").length;
  const totalDocFiles  = Object.values(docFiles).reduce((s, arr) => s + arr.length, 0);
  const totalPaid      = payments.filter(p => p.status === "paid").reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalPending   = payments.filter(p => p.status !== "paid").reduce((s, p) => s + (Number(p.amount_due || p.amount) || 0), 0);

  return (
    <>
      {viewerFile && <DocumentViewer url={viewerFile.url} name={viewerFile.name} onClose={() => setViewerFile(null)} />}

      <div
        onClick={e => e.target === e.currentTarget && onClose()}
        style={{
          position: "fixed", inset: 0, background: "rgba(13,31,78,0.55)",
          display: "flex", alignItems: "flex-start", justifyContent: "center",
          zIndex: 1000, padding: "20px", overflowY: "auto", backdropFilter: "blur(2px)",
        }}
      >
        <div style={{
          background: "#fff", borderRadius: "18px", width: "100%", maxWidth: "1080px",
          margin: "auto", boxShadow: "0 24px 80px rgba(13,31,78,0.25)",
          display: "flex", flexDirection: "column", minHeight: "640px",
          animation: "modalIn 0.22s cubic-bezier(.34,1.56,.64,1)",
        }}>
          <style>{`
            @keyframes modalIn { from{opacity:0;transform:scale(0.96) translateY(8px)}to{opacity:1;transform:scale(1) translateY(0)} }
            .tab-pane{display:none;padding:24px;overflow-y:auto;max-height:480px}
            .tab-pane.active{display:block}
            .note-item:hover .note-del{opacity:1!important}
            .task-row:hover .task-del{opacity:1!important}
            .doc-file:hover{background:#f0fdf4!important}
            .doc-file:hover .file-del{opacity:1!important}
            .pay-row:hover{background:#fafbfd!important}
            .pay-row:hover .pay-del{opacity:1!important}
          `}</style>

          {/* HEADER */}
          <div style={{ padding: "20px 28px 0", borderBottom: `1px solid ${C.border}` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <div style={{
                  width: "56px", height: "56px", borderRadius: "50%", flexShrink: 0,
                  background: `linear-gradient(135deg, ${C.navy}, #1a3060)`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#fff", fontSize: "20px", fontWeight: "800",
                }}>
                  {initials(applicant.name)}
                </div>
                <div>
                  <div style={{ fontSize: "22px", fontWeight: "800", color: C.navy }}>{applicant.name}</div>
                  <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", fontSize: "12px", color: C.muted, marginTop: "3px" }}>
                    {applicant.email && (
                      <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <Mail size={11} /> {applicant.email}
                      </span>
                    )}
                    {applicant.phone && (
                      <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <Phone size={11} /> {applicant.phone}
                      </span>
                    )}
                    {applicant.country && (
                      <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <MapPin size={11} /> {countryObj?.flag} {applicant.country}
                        {applicant.course ? ` · ${applicant.course}` : ""}
                      </span>
                    )}
                    {applicant.created_at && (
                      <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <Calendar size={11} />
                        {new Date(applicant.created_at).toLocaleDateString("en-NP", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                    )}
                    {applicant.email && (
                      <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#16a34a", fontWeight: "600" }}>
                        <GraduationCap size={11} /> Has portal
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
                {canEdit && (
                  <button onClick={onEdit} style={{ ...btnBase, padding: "8px 14px", background: C.navy, color: "#fff", fontSize: "12px" }}>
                    <Edit2 size={13} /> Edit
                  </button>
                )}
                {canDelete && (
                  <button onClick={onDelete} style={{ ...btnBase, padding: "8px 14px", background: "transparent", border: `1.5px solid #fecaca`, color: C.danger, fontSize: "12px" }}>
                    <Trash2 size={13} />
                  </button>
                )}
                <button onClick={onClose} style={{ ...btnBase, padding: "8px 14px", background: "transparent", border: `1.5px solid ${C.border}`, color: C.muted }}>
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Stage stepper */}
            <div style={{ display: "flex", alignItems: "center", overflowX: "auto", margin: "0 -28px", padding: "0 28px" }}>
              {STAGES.map((s, idx) => {
                const done = idx < stageIdx;
                const active = idx === stageIdx;
                return (
                  <div key={s.key} style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
                    <div
                      onClick={() => changeStage(s.key)}
                      style={{
                        display: "flex", alignItems: "center", gap: "8px",
                        padding: "10px 14px 12px",
                        borderBottom: `3px solid ${active ? s.color : done ? C.gold : "transparent"}`,
                        cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.15s",
                      }}
                    >
                      <div style={{
                        width: "28px", height: "28px", borderRadius: "50%", flexShrink: 0,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        background: done ? "#fef9ec" : active ? s.bg : C.offWhite,
                        color: done ? C.gold : active ? s.color : C.muted,
                        border: `2px solid ${done ? C.gold : active ? s.color : C.border}`,
                      }}>
                        {done
                          ? <Check size={12} />
                          : <span style={{ fontSize: "10px", fontWeight: "800" }}>{idx + 1}</span>
                        }
                      </div>
                      <div style={{ fontSize: "11px", fontWeight: "700", color: active ? C.navy : C.muted }}>
                        {s.label}
                      </div>
                    </div>
                    {idx < STAGES.length - 1 && (
                      <ChevronRight size={12} color={C.border} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* BODY */}
          <div style={{ display: "flex", flex: 1, minHeight: 0 }}>

            {/* Tab sidebar */}
            <div style={{ width: "160px", borderRight: `1px solid ${C.border}`, padding: "16px 8px", flexShrink: 0, display: "flex", flexDirection: "column", gap: "2px" }}>
              {TABS.map(({ key, Icon, label }) => (
                <button key={key} onClick={() => setActiveTab(key)} style={{
                  display: "flex", alignItems: "center", gap: "8px",
                  width: "100%", padding: "10px 12px", border: "none", borderRadius: "8px",
                  background: activeTab === key ? `${C.navy}10` : "transparent",
                  cursor: "pointer", fontFamily: "inherit",
                  borderLeft: `3px solid ${activeTab === key ? C.navy : "transparent"}`,
                }}>
                  <Icon size={15} color={activeTab === key ? C.navy : C.muted} />
                  <span style={{ fontSize: "12px", fontWeight: activeTab === key ? "700" : "500",
                    color: activeTab === key ? C.navy : C.muted }}>
                    {label}
                  </span>
                </button>
              ))}

              {/* Quick stats */}
              <div style={{ marginTop: "auto", padding: "12px 8px", borderTop: `1px solid ${C.border}` }}>
                <div style={{ fontSize: "10px", color: C.muted, marginBottom: "8px", fontWeight: "700", textTransform: "uppercase" }}>Quick Info</div>
                {[
                  { Icon: FileText,   text: `Docs: ${docsSubmitted}/${DOCS_REQUIRED.length}` },
                  { Icon: Paperclip,  text: `Files: ${totalDocFiles}` },
                  { Icon: CheckSquare,text: `Tasks: ${tasks.filter(t => t.status === "done").length}/${tasks.length}` },
                  { Icon: CreditCard, text: `Paid: Rs.${(totalPaid/1000).toFixed(0)}K` },
                ].map(({ Icon, text }) => (
                  <div key={text} style={{ display: "flex", alignItems: "center", gap: "6px",
                    fontSize: "11px", color: C.navy, marginBottom: "5px" }}>
                    <Icon size={11} color={C.muted} /> {text}
                  </div>
                ))}
              </div>
            </div>

            {/* Tab content */}
            <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
              {loading ? (
                <div style={{ padding: "48px", textAlign: "center", color: C.muted,
                  display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                  <Spin size={24} />
                  <div style={{ fontSize: "13px" }}>Loading profile…</div>
                </div>
              ) : (
                <>
                  {/* ── COUNSELOR ────────────────────────────────────── */}
                  <div className={`tab-pane${activeTab === "counselor" ? " active" : ""}`}>
                    <div style={{ background: C.offWhite, borderRadius: "12px", padding: "18px",
                      marginBottom: "20px", border: `1px solid ${C.border}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                        <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy }}>Add Counseling Session</div>
                        <label style={{ display: "flex", alignItems: "center", gap: "8px",
                          fontSize: "12px", color: C.muted, cursor: "pointer" }}>
                          <input type="checkbox" checked={sessionForm.counseling_complete}
                            onChange={e => setSessionForm(f => ({ ...f, counseling_complete: e.target.checked }))}
                            style={{ accentColor: C.navy }} />
                          Counseling Complete
                        </label>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                        <input style={inputStyle} placeholder="University name" value={sessionForm.university}
                          onChange={e => setSessionForm(f => ({ ...f, university: e.target.value }))} />
                        <input style={inputStyle} placeholder="Course / program" value={sessionForm.course}
                          onChange={e => setSessionForm(f => ({ ...f, course: e.target.value }))} />
                        <select style={selectStyle} value={sessionForm.intake}
                          onChange={e => setSessionForm(f => ({ ...f, intake: e.target.value }))}>
                          <option value="">Select Intake</option>
                          {INTAKES.map(i => <option key={i}>{i}</option>)}
                        </select>
                        <select style={selectStyle} value={sessionForm.year}
                          onChange={e => setSessionForm(f => ({ ...f, year: e.target.value }))}>
                          <option value="">Select Year</option>
                          {YEARS.map(y => <option key={y}>{y}</option>)}
                        </select>
                      </div>
                      <button onClick={saveSession} disabled={saving.session}
                        style={{ ...btnBase, background: C.navy, color: "#fff", padding: "8px 18px", fontSize: "12px" }}>
                        {saving.session ? <><Spin size={12} /> Saving…</> : <><Check size={12} /> Save Session</>}
                      </button>
                    </div>

                    <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy, marginBottom: "12px" }}>
                      Counseling Sessions
                    </div>
                    {sessions.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "32px", color: C.muted, fontSize: "13px" }}>
                        No sessions yet
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {sessions.map(s => (
                          <div key={s.id} style={{ display: "flex", justifyContent: "space-between",
                            alignItems: "center", padding: "12px 14px", background: "#fff",
                            borderRadius: "10px", border: `1px solid ${C.border}` }}>
                            <div>
                              <div style={{ fontSize: "13px", fontWeight: "600", color: C.navy }}>{s.university}</div>
                              <div style={{ fontSize: "12px", color: C.muted }}>
                                {s.course}{s.intake ? ` · ${s.intake} ${s.year}` : ""}
                              </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              {s.counseling_complete && <Badge color="#16a34a" bg="#dcfce7">Complete</Badge>}
                              <span style={{ fontSize: "11px", color: C.muted }}>{relTime(s.created_at)}</span>
                              <button onClick={() => deleteSession(s.id)}
                                style={{ background: "none", border: "none", cursor: "pointer",
                                  color: C.muted, display: "flex", padding: "2px" }}>
                                <X size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* ── DOCUMENTS ────────────────────────────────────── */}
                  <div className={`tab-pane${activeTab === "documents" ? " active" : ""}`}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                      <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy }}>Documents</div>
                      <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "13px", color: C.muted }}>
                          <CheckCircle size={13} color="#16a34a" /> {docsSubmitted}/{DOCS_REQUIRED.length} submitted
                        </span>
                        <span style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "13px", color: C.muted }}>
                          <Paperclip size={13} /> {totalDocFiles} file{totalDocFiles !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>

                    <div style={{ height: "6px", background: C.border, borderRadius: "3px",
                      overflow: "hidden", marginBottom: "18px" }}>
                      <div style={{ height: "100%", width: `${Math.round((docsSubmitted / DOCS_REQUIRED.length) * 100)}%`,
                        background: "#16a34a", transition: "width 0.4s" }} />
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      {DOCS_REQUIRED.map(doc => {
                        const status = docs[doc.id] || "missing";
                        const statusObj = DOC_STATUS_OPTS.find(s => s.key === status);
                        const isSaving = saving[`doc_${doc.id}`];
                        const files = docFiles[doc.id] || [];
                        const isExpanded = expandedDoc === doc.id;

                        return (
                          <div key={doc.id} style={{
                            background: status === "submitted" ? "#f0fdf4" : "#fff",
                            borderRadius: "12px",
                            border: `1px solid ${status === "submitted" ? "#bbf7d0" : C.border}`,
                            overflow: "hidden",
                          }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px" }}>
                              <div style={{ flexShrink: 0 }}>
                                {isSaving ? <Spin size={15} /> : <DocStatusIcon status={status} size={15} />}
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: "13px", fontWeight: "500", color: C.navy }}>{doc.label}</div>
                                {files.length > 0 && (
                                  <div style={{ display: "flex", alignItems: "center", gap: "4px",
                                    fontSize: "11px", color: C.muted, marginTop: "2px" }}>
                                    <Paperclip size={10} /> {files.length} file{files.length !== 1 ? "s" : ""}
                                  </div>
                                )}
                              </div>

                              {/* Status buttons */}
                              <div style={{ display: "flex", gap: "4px", flexShrink: 0 }}>
                                {DOC_STATUS_OPTS.map(opt => (
                                  <button key={opt.key} onClick={() => setDocStatus(doc.id, opt.key)} title={opt.label}
                                    style={{
                                      padding: "4px 8px", fontSize: "10px", fontWeight: "700",
                                      border: `1.5px solid ${status === opt.key ? opt.color : C.border}`,
                                      borderRadius: "6px", cursor: "pointer", fontFamily: "inherit",
                                      background: status === opt.key ? opt.bg : "#fff",
                                      color: status === opt.key ? opt.color : C.muted,
                                    }}>
                                    {opt.label}
                                  </button>
                                ))}
                              </div>

                              <button
                                onClick={() => setExpandedDoc(isExpanded ? null : doc.id)}
                                style={{ ...btnBase, padding: "5px 10px", fontSize: "11px",
                                  background: isExpanded ? C.navy : C.offWhite,
                                  color: isExpanded ? "#fff" : C.navy, flexShrink: 0 }}>
                                <Upload size={12} />
                                {isExpanded ? "Close" : "Upload"}
                                {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                              </button>
                            </div>

                            {isExpanded && (
                              <div style={{ padding: "0 14px 14px", borderTop: `1px solid ${C.border}` }}>
                                <div style={{ paddingTop: "12px" }}>
                                  <DocUploadArea
                                    applicantId={applicant.id}
                                    docId={doc.id}
                                    onUploadDone={handleFileUploaded}
                                  />
                                </div>
                                {files.length > 0 && (
                                  <div style={{ marginTop: "10px" }}>
                                    <div style={{ fontSize: "11px", fontWeight: "700", color: C.muted,
                                      textTransform: "uppercase", marginBottom: "6px" }}>
                                      Uploaded Files
                                    </div>
                                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                      {files.map(f => (
                                        <div key={f.id} className="doc-file" style={{
                                          display: "flex", alignItems: "center", gap: "10px",
                                          padding: "8px 10px", background: "#fafafa", borderRadius: "8px",
                                          border: `1px solid ${C.border}`, transition: "background 0.1s",
                                        }}>
                                          <FileTypeIcon name={f.file_name} size={18} />
                                          <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: "12px", fontWeight: "600", color: C.navy,
                                              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                              {f.file_name}
                                            </div>
                                            <div style={{ fontSize: "11px", color: C.muted }}>
                                              {formatBytes(f.file_size)} · {relTime(f.created_at)}
                                            </div>
                                          </div>
                                          <button onClick={() => openFile(f)}
                                            style={{ ...btnBase, padding: "5px 10px", fontSize: "11px",
                                              background: C.navy, color: "#fff", flexShrink: 0 }}>
                                            <Eye size={12} /> View
                                          </button>
                                          <a href={f.file_url} target="_blank" rel="noopener noreferrer"
                                            download={f.file_name} onClick={e => e.stopPropagation()}
                                            style={{ ...btnBase, padding: "5px 10px", fontSize: "11px",
                                              background: "#f1f5f9", color: C.navy, textDecoration: "none", flexShrink: 0 }}>
                                            <Download size={12} />
                                          </a>
                                          <button className="file-del" onClick={() => deleteFile(f)}
                                            disabled={deletingFile === f.id}
                                            style={{ background: "none", border: "none", cursor: "pointer",
                                              color: C.danger, opacity: 0, transition: "opacity 0.15s",
                                              flexShrink: 0, display: "flex", padding: "4px" }}>
                                            {deletingFile === f.id ? <Spin size={14} /> : <Trash2 size={14} />}
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ── APPLICATION ──────────────────────────────────── */}
                  <div className={`tab-pane${activeTab === "application" ? " active" : ""}`}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                      <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy }}>Application Status</div>
                      <select value={appStatus} onChange={e => saveAppStatus(e.target.value)}
                        disabled={saving.appStatus} style={{ ...selectStyle, width: "200px" }}>
                        {APP_STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                      </select>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      {APP_STATUSES.filter(s => s.key).map((s, idx) => {
                        const statusIdx = APP_STATUSES.filter(x => x.key).findIndex(x => x.key === appStatus);
                        const done = idx < statusIdx;
                        const active = s.key === appStatus;
                        const future = idx > statusIdx;
                        return (
                          <div key={s.key} style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
                              <div style={{
                                width: "32px", height: "32px", borderRadius: "50%",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                background: done ? "#dcfce7" : active ? s.bg : C.offWhite,
                                color: done ? "#16a34a" : active ? s.color : C.muted,
                                border: `2px solid ${done ? "#16a34a" : active ? s.color : C.border}`,
                              }}>
                                {done ? <Check size={14} /> : <span style={{ fontSize: "11px", fontWeight: "700" }}>{idx+1}</span>}
                              </div>
                              {idx < APP_STATUSES.filter(x => x.key).length - 1 && (
                                <div style={{ width: "2px", height: "28px", background: done ? "#16a34a" : C.border, margin: "4px 0" }} />
                              )}
                            </div>
                            <div style={{ paddingTop: "6px", paddingBottom: "8px" }}>
                              <div style={{ fontSize: "13px", fontWeight: active ? "700" : "500",
                                color: active ? s.color : future ? C.muted : C.navy }}>
                                {s.label}
                              </div>
                              {active && <div style={{ fontSize: "11px", color: C.muted, marginTop: "2px" }}>Current status</div>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ── VISA ─────────────────────────────────────────── */}
                  <div className={`tab-pane${activeTab === "visa" ? " active" : ""}`}>
                    <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy, marginBottom: "18px" }}>
                      Visa Application Tracker
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "24px" }}>
                      {VISA_STATUSES.filter(v => v.key).map(v => (
                        <button key={v.key} onClick={() => setVisaStatus(v.key)} style={{
                          padding: "8px 16px", border: `2px solid ${visaStatus === v.key ? v.color || C.navy : C.border}`,
                          borderRadius: "20px", cursor: "pointer", fontFamily: "inherit", fontSize: "12px", fontWeight: "600",
                          background: visaStatus === v.key ? v.bg || C.offWhite : "#fff",
                          color: visaStatus === v.key ? v.color || C.navy : C.muted, transition: "all 0.15s",
                        }}>
                          {v.label}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                      <div>
                        <label style={{ fontSize: "11px", fontWeight: "700", color: C.navy, display: "block",
                          marginBottom: "5px", textTransform: "uppercase" }}>Appointment Date</label>
                        <input type="date" style={inputStyle} value={visaAptDate} onChange={e => setVisaAptDate(e.target.value)} />
                      </div>
                      <div>
                        <label style={{ fontSize: "11px", fontWeight: "700", color: C.navy, display: "block",
                          marginBottom: "5px", textTransform: "uppercase" }}>Current Status</label>
                        <select style={selectStyle} value={visaStatus} onChange={e => setVisaStatus(e.target.value)}>
                          {VISA_STATUSES.map(v => <option key={v.key} value={v.key}>{v.label}</option>)}
                        </select>
                      </div>
                    </div>
                    <div style={{ marginBottom: "14px" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: C.navy, display: "block",
                        marginBottom: "5px", textTransform: "uppercase" }}>Visa Notes</label>
                      <textarea style={{ ...inputStyle, minHeight: "90px", resize: "vertical" }}
                        placeholder="Visa office notes, requirements, follow-ups…"
                        value={visaNotes} onChange={e => setVisaNotes(e.target.value)} />
                    </div>
                    <button onClick={saveVisa} disabled={saving.visa}
                      style={{ ...btnBase, background: C.navy, color: "#fff", fontSize: "12px" }}>
                      {saving.visa ? <><Spin size={13} /> Saving…</> : <><Check size={13} /> Save Visa Info</>}
                    </button>
                  </div>

                  {/* ── TASKS ────────────────────────────────────────── */}
                  <div className={`tab-pane${activeTab === "tasks" ? " active" : ""}`}>
                    <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy, marginBottom: "14px" }}>Tasks</div>
                    <div style={{ display: "flex", gap: "8px", marginBottom: "18px", flexWrap: "wrap" }}>
                      <input style={{ ...inputStyle, flex: 2, minWidth: "160px" }} placeholder="Task title…"
                        value={newTask.title} onChange={e => setNewTask(t => ({ ...t, title: e.target.value }))}
                        onKeyDown={e => e.key === "Enter" && addTask()} />
                      <input type="date" style={{ ...inputStyle, flex: 1, minWidth: "120px" }}
                        value={newTask.due_date} onChange={e => setNewTask(t => ({ ...t, due_date: e.target.value }))} />
                      <select style={{ ...selectStyle, flex: 1, minWidth: "100px" }}
                        value={newTask.priority} onChange={e => setNewTask(t => ({ ...t, priority: e.target.value }))}>
                        {PRIORITIES.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
                      </select>
                      <button onClick={addTask} disabled={saving.task}
                        style={{ ...btnBase, background: C.navy, color: "#fff", padding: "9px 14px", fontSize: "12px" }}>
                        <Plus size={14} /> Add
                      </button>
                    </div>
                    {tasks.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "32px", color: C.muted, fontSize: "13px" }}>
                        No tasks yet
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                        {tasks.map(t => {
                          const done = t.status === "done";
                          const overdue = t.due_date && t.due_date < new Date().toISOString().split("T")[0] && !done;
                          return (
                            <div key={t.id} className="task-row" style={{
                              display: "flex", alignItems: "center", gap: "10px",
                              padding: "10px 12px",
                              background: done ? "#f0fdf4" : C.offWhite,
                              borderRadius: "9px",
                              border: `1px solid ${done ? "#bbf7d0" : C.border}`,
                            }}>
                              <button onClick={() => toggleTask(t.id, t.status)}
                                style={{ background: "none", border: "none", cursor: "pointer",
                                  color: done ? "#16a34a" : C.border, display: "flex", padding: 0, flexShrink: 0 }}>
                                {done ? <CheckSquare size={16} color="#16a34a" /> : <Square size={16} color={C.border} />}
                              </button>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: "13px", fontWeight: "500",
                                  color: done ? C.muted : C.navy, textDecoration: done ? "line-through" : "none" }}>
                                  {t.title}
                                </div>
                                {t.due_date && (
                                  <div style={{ display: "flex", alignItems: "center", gap: "4px",
                                    fontSize: "11px", color: overdue ? C.danger : C.muted, marginTop: "2px" }}>
                                    {overdue && <AlertCircle size={10} />}
                                    <Calendar size={10} /> {t.due_date}
                                  </div>
                                )}
                              </div>
                              <button className="task-del" onClick={() => deleteTask(t.id)}
                                style={{ background: "none", border: "none", cursor: "pointer",
                                  color: C.muted, opacity: 0, transition: "opacity 0.15s",
                                  display: "flex", padding: "2px", flexShrink: 0 }}>
                                <X size={14} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* ── PAYMENTS ─────────────────────────────────────── */}
                  <div className={`tab-pane${activeTab === "payments" ? " active" : ""}`}>

                    {/* Header row */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                      <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy }}>Payment Records</div>
                      <button
                        onClick={() => setShowPayForm(v => !v)}
                        style={{
                          ...btnBase, padding: "8px 16px", fontSize: "12px",
                          background: showPayForm ? C.muted : C.navy, color: "#fff",
                          boxShadow: showPayForm ? "none" : "0 2px 8px rgba(13,31,78,0.18)",
                        }}>
                        {showPayForm ? <><X size={13} /> Cancel</> : <><Plus size={13} /> Log Payment</>}
                      </button>
                    </div>

                    {/* ── LOG PAYMENT INLINE FORM ── */}
                    {showPayForm && (
                      <form onSubmit={logPayment} style={{
                        background: "#f7f8fc", border: `1.5px solid ${C.navy}22`,
                        borderRadius: "12px", padding: "16px", marginBottom: "16px",
                      }}>
                        <div style={{ fontSize: "12px", fontWeight: "700", color: C.navy,
                          textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: "12px" }}>
                          💳 New Payment — {applicant.name}
                        </div>

                        {/* Row 1: type + amount due + amount paid */}
                        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                          <div>
                            <label style={{ fontSize: "10px", fontWeight: "700", color: C.muted,
                              display: "block", marginBottom: "3px", textTransform: "uppercase" }}>Type</label>
                            <select style={{ ...inputStyle, fontSize: "12px" }}
                              value={payForm.type}
                              onChange={e => setPayForm(f => ({ ...f, type: e.target.value }))}>
                              {["Counseling Fee","Application Fee","Visa Processing Fee","Full Package Fee","Test Prep Fee","Other"]
                                .map(t => <option key={t}>{t}</option>)}
                            </select>
                          </div>
                          <div>
                            <label style={{ fontSize: "10px", fontWeight: "700", color: C.muted,
                              display: "block", marginBottom: "3px", textTransform: "uppercase" }}>Amount Due (Rs)</label>
                            <input type="number" min="0" style={{ ...inputStyle, fontSize: "12px" }}
                              placeholder="0"
                              value={payForm.amount_due}
                              onChange={e => setPayForm(f => ({ ...f, amount_due: e.target.value }))} />
                          </div>
                          <div>
                            <label style={{ fontSize: "10px", fontWeight: "700", color: C.muted,
                              display: "block", marginBottom: "3px", textTransform: "uppercase" }}>Amount Paid (Rs) *</label>
                            <input required type="number" min="0" style={{ ...inputStyle, fontSize: "12px" }}
                              placeholder="0"
                              value={payForm.amount}
                              onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} />
                          </div>
                        </div>

                        {/* Row 2: status + date + method */}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                          <div>
                            <label style={{ fontSize: "10px", fontWeight: "700", color: C.muted,
                              display: "block", marginBottom: "3px", textTransform: "uppercase" }}>Status</label>
                            <select style={{ ...inputStyle, fontSize: "12px" }}
                              value={payForm.status}
                              onChange={e => setPayForm(f => ({ ...f, status: e.target.value }))}>
                              <option value="paid">✅ Paid</option>
                              <option value="partial">🟡 Partial</option>
                              <option value="pending">🔴 Pending</option>
                            </select>
                          </div>
                          <div>
                            <label style={{ fontSize: "10px", fontWeight: "700", color: C.muted,
                              display: "block", marginBottom: "3px", textTransform: "uppercase" }}>Date</label>
                            <input type="date" style={{ ...inputStyle, fontSize: "12px" }}
                              value={payForm.date}
                              onChange={e => setPayForm(f => ({ ...f, date: e.target.value }))} />
                          </div>
                          <div>
                            <label style={{ fontSize: "10px", fontWeight: "700", color: C.muted,
                              display: "block", marginBottom: "3px", textTransform: "uppercase" }}>Mode</label>
                            <select style={{ ...inputStyle, fontSize: "12px" }}
                              value={payForm.method}
                              onChange={e => setPayForm(f => ({ ...f, method: e.target.value }))}>
                              {["Cash","eSewa","Khalti","Bank Transfer","Cheque"].map(m => <option key={m}>{m}</option>)}
                            </select>
                          </div>
                        </div>

                        {/* Row 3: notes */}
                        <div style={{ marginBottom: "12px" }}>
                          <label style={{ fontSize: "10px", fontWeight: "700", color: C.muted,
                            display: "block", marginBottom: "3px", textTransform: "uppercase" }}>Remarks</label>
                          <input style={{ ...inputStyle, fontSize: "12px" }}
                            placeholder="Optional note…"
                            value={payForm.notes}
                            onChange={e => setPayForm(f => ({ ...f, notes: e.target.value }))} />
                        </div>

                        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                          <button type="button" onClick={() => setShowPayForm(false)}
                            style={{ ...btnBase, padding: "7px 14px", fontSize: "12px",
                              background: "transparent", border: `1.5px solid ${C.border}`, color: C.navy }}>
                            Cancel
                          </button>
                          <button type="submit" disabled={saving.pay}
                            style={{ ...btnBase, padding: "7px 16px", fontSize: "12px",
                              background: saving.pay ? C.muted : "#16a34a", color: "#fff" }}>
                            {saving.pay ? <><Spin size={12} /> Saving…</> : <><Check size={12} /> Save Payment</>}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Summary mini-cards */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
                      <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px", padding: "12px 14px" }}>
                        <div style={{ fontSize: "10px", fontWeight: "700", color: "#16a34a", textTransform: "uppercase", marginBottom: "4px" }}>Total Paid</div>
                        <div style={{ fontSize: "20px", fontWeight: "800", color: "#16a34a" }}>Rs. {totalPaid.toLocaleString()}</div>
                      </div>
                      <div style={{ background: "#fef3c7", border: "1px solid #fde68a", borderRadius: "10px", padding: "12px 14px" }}>
                        <div style={{ fontSize: "10px", fontWeight: "700", color: "#d97706", textTransform: "uppercase", marginBottom: "4px" }}>Pending</div>
                        <div style={{ fontSize: "20px", fontWeight: "800", color: "#d97706" }}>Rs. {totalPending.toLocaleString()}</div>
                      </div>
                    </div>

                    {/* Payment list */}
                    {payments.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "40px 32px", color: C.muted, fontSize: "13px" }}>
                        <div style={{ fontSize: "32px", marginBottom: "10px", opacity: 0.25 }}>💰</div>
                        <div style={{ fontWeight: "700", fontSize: "14px", color: C.navy, marginBottom: "6px" }}>No payments yet</div>
                        <div style={{ marginBottom: "14px" }}>Click "Log Payment" above to record the first payment.</div>
                        <button onClick={() => setShowPayForm(true)}
                          style={{ ...btnBase, padding: "8px 18px", fontSize: "12px",
                            background: C.navy, color: "#fff" }}>
                          <Plus size={13} /> Log First Payment
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {payments.map(p => {
                          const isPaid = p.status === "paid";
                          const isPartial = p.status === "partial";
                          const statusColor = isPaid ? "#16a34a" : isPartial ? "#d97706" : "#dc2626";
                          const statusBg    = isPaid ? "#dcfce7"  : isPartial ? "#fef3c7" : "#fef2f2";
                          return (
                            <div key={p.id}
                              className="pay-row"
                              style={{
                                display: "flex", justifyContent: "space-between", alignItems: "center",
                                padding: "12px 14px", background: "#fff", borderRadius: "10px",
                                border: `1px solid ${C.border}`,
                              }}>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: "13px", fontWeight: "600", color: C.navy }}>
                                  {p.type || p.description || "Payment"}
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px",
                                  fontSize: "11px", color: C.muted, marginTop: "3px", flexWrap: "wrap" }}>
                                  <span style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                                    <Calendar size={10} />
                                    {p.date ? new Date(p.date).toLocaleDateString("en-NP", { year: "numeric", month: "short", day: "numeric" }) : "—"}
                                  </span>
                                  {p.method && <span>💳 {p.method}</span>}
                                  {p.receipt_no && <span style={{ fontFamily: "monospace", fontSize: "10px" }}>#{p.receipt_no}</span>}
                                </div>
                                {p.notes && (
                                  <div style={{ fontSize: "11px", color: C.muted, marginTop: "2px", fontStyle: "italic" }}>
                                    {p.notes}
                                  </div>
                                )}
                              </div>
                              <div style={{ textAlign: "right", flexShrink: 0, marginLeft: "12px" }}>
                                <div style={{ fontSize: "15px", fontWeight: "800", color: statusColor }}>
                                  Rs. {Number(p.amount || 0).toLocaleString()}
                                </div>
                                {Number(p.amount_due) > 0 && p.amount_due !== p.amount && (
                                  <div style={{ fontSize: "11px", color: C.muted }}>
                                    of Rs. {Number(p.amount_due).toLocaleString()}
                                  </div>
                                )}
                                <span style={{
                                  display: "inline-block", fontSize: "10px", fontWeight: "700",
                                  padding: "2px 8px", borderRadius: "6px", marginTop: "4px",
                                  color: statusColor, background: statusBg,
                                }}>
                                  {(p.status || "due").toUpperCase()}
                                </span>
                              </div>
                              {/* action buttons — print always visible, delete on hover */}
                              <div style={{ display: "flex", gap: "5px", flexShrink: 0, marginLeft: "12px" }}>
                                <button
                                  onClick={() => printReceipt(p)}
                                  title="Print receipt"
                                  style={{
                                    padding: "5px 10px", border: `1.5px solid ${C.border}`,
                                    borderRadius: "6px", background: "#fff", cursor: "pointer",
                                    fontSize: "12px", color: C.muted,
                                    fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "600",
                                    display: "flex", alignItems: "center", gap: "4px",
                                  }}>
                                  🖨️
                                </button>
                                <button
                                  className="pay-del"
                                  onClick={() => deletePayment(p.id)}
                                  title="Delete"
                                  style={{
                                    padding: "5px 10px", border: "1.5px solid #fecaca",
                                    borderRadius: "6px", background: "#fef2f2", cursor: "pointer",
                                    fontSize: "12px", color: "#dc2626", opacity: 0,
                                    transition: "opacity 0.15s", display: "flex", alignItems: "center",
                                  }}>
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* NOTES SIDEBAR */}
            <div style={{ width: "260px", borderLeft: `1px solid ${C.border}`,
              display: "flex", flexDirection: "column", flexShrink: 0 }}>
              <div style={{ padding: "16px 18px", borderBottom: `1px solid ${C.border}`,
                display: "flex", alignItems: "center", gap: "8px",
                fontSize: "14px", fontWeight: "700", color: C.navy }}>
                <StickyNote size={15} /> Notes
              </div>
              <div style={{ flex: 1, overflowY: "auto", padding: "12px 14px",
                display: "flex", flexDirection: "column", gap: "8px" }}>
                {notes.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "24px", color: C.muted, fontSize: "12px" }}>
                    No notes yet
                  </div>
                ) : (
                  notes.map(n => (
                    <div key={n.id} className="note-item" style={{ padding: "10px 12px",
                      background: "#fefce8", borderRadius: "8px", border: "1px solid #fef08a", position: "relative" }}>
                      <div style={{ fontSize: "12px", color: "#78350f", lineHeight: 1.5 }}>{n.content}</div>
                      <div style={{ fontSize: "10px", color: "#a16207", marginTop: "4px" }}>
                        {n.author_name || "Staff"} · {relTime(n.created_at)}
                      </div>
                      <button className="note-del" onClick={() => deleteNote(n.id)}
                        style={{ position: "absolute", top: "6px", right: "6px", background: "none",
                          border: "none", cursor: "pointer", color: C.muted, opacity: 0,
                          transition: "opacity 0.15s", display: "flex", padding: "2px" }}>
                        <X size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div style={{ padding: "12px 14px", borderTop: `1px solid ${C.border}` }}>
                <textarea value={newNote} onChange={e => setNewNote(e.target.value)}
                  placeholder="Add a note…" rows={3}
                  style={{ ...inputStyle, resize: "none", marginBottom: "8px", fontSize: "12px" }} />
                <button onClick={addNote} disabled={saving.note || !newNote.trim()}
                  style={{ ...btnBase, background: C.navy, color: "#fff", width: "100%",
                    padding: "8px", fontSize: "12px", justifyContent: "center",
                    opacity: !newNote.trim() ? 0.5 : 1 }}>
                  {saving.note ? <Spin size={13} /> : <Plus size={13} />}
                  {saving.note ? "Saving…" : "Add Note"}
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function ApplicantsPage({ user }) {
  const role      = user?.role;
  const canAdd    = PERMISSIONS.canAddApplicant(role);
  const canEdit   = PERMISSIONS.canEditApplicant(role);
  const canDelete = PERMISSIONS.canDeleteApplicant(role);

  const [applicants, setApplicants]           = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [saving, setSaving]                   = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [search, setSearch]                   = useState("");
  const [stageFilter, setStageFilter]         = useState("");
  const [priorityFilter, setPriorityFilter]   = useState("");
  const [countryFilter, setCountryFilter]     = useState("");
  const [page, setPage]                       = useState(1);
  const [showAdd, setShowAdd]                 = useState(false);
  const [selected, setSelected]               = useState(null);
  const [editing, setEditing]                 = useState(null);
  const [toast, setToast]                     = useState(null);

  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  }

  const fetchApplicants = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from("applicants").select("*").order("updated_at", { ascending: false });
      if (error) throw error;
      setApplicants(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchApplicants(); }, [fetchApplicants]);

  useEffect(() => {
    const ch = supabase.channel("applicants_rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "applicants" }, fetchApplicants)
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, [fetchApplicants]);

  async function createStudentAccount(applicantData, applicantId) {
    if (!applicantData.email || !applicantData.phone) return null;
    try {
      setCreatingAccount(true);
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: applicantData.email.toLowerCase().trim(),
        password: applicantData.phone.trim(),
        options: { data: { name: applicantData.name, role: "student" } },
      });
      if (authError?.message?.includes("already registered")) return null;
      if (authError) throw authError;
      const authUserId = authData?.user?.id;
      if (!authUserId) return null;
      await supabase.from("staff_profiles").insert({
        user_id: authUserId, name: applicantData.name,
        email: applicantData.email.toLowerCase().trim(),
        phone: applicantData.phone, role: "student", applicant_id: applicantId,
      });
      return authUserId;
    } catch (err) {
      showToast(`Account note: ${err.message}`, "warn");
      return null;
    } finally {
      setCreatingAccount(false);
    }
  }

  async function handleSave(form) {
    setSaving(true);
    try {
      if (form.id) {
        const { data, error } = await supabase.from("applicants")
          .update({ ...form, updated_at: new Date().toISOString() })
          .eq("id", form.id).select().single();
        if (error) throw error;
        setApplicants(arr => arr.map(a => a.id === form.id ? data : a));
        if (selected?.id === form.id) setSelected(data);
        showToast("Applicant updated.");
      } else {
        const { data, error } = await supabase.from("applicants")
          .insert({ ...form, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .select().single();
        if (error) throw error;
        setApplicants(arr => [data, ...arr]);
        if (form.email && form.phone) {
          const authId = await createStudentAccount(form, data.id);
          if (authId) {
            showToast(`Applicant added. Portal: ${form.email} / ${form.phone}`);
          } else {
            showToast("Applicant added.");
          }
        } else {
          showToast("Applicant added.");
        }
      }
      setShowAdd(false);
      setEditing(null);
    } catch (err) {
      alert("Error saving: " + err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Permanently delete this applicant?")) return;
    await supabase.from("applicants").delete().eq("id", id);
    setApplicants(arr => arr.filter(a => a.id !== id));
    setSelected(null);
    showToast("Applicant deleted.", "warn");
  }

  function handleStageChange(id, patch) {
    setApplicants(arr => arr.map(a => a.id === id ? { ...a, ...patch } : a));
    setSelected(s => s?.id === id ? { ...s, ...patch } : s);
  }

  const filtered = applicants.filter(a => {
    const q = search.toLowerCase();
    return (
      (!q || [a.name, a.phone, a.email, a.country].some(v => (v || "").toLowerCase().includes(q)))
      && (!stageFilter || a.stage === stageFilter)
      && (!priorityFilter || a.priority === priorityFilter)
      && (!countryFilter || a.country === countryFilter)
    );
  });

  const paged      = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const stageCounts = {};
  applicants.forEach(a => { stageCounts[a.stage] = (stageCounts[a.stage] || 0) + 1; });

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: "20px", right: "24px", zIndex: 9999,
          background: toast.type === "warn" ? "#fef3c7" : "#dcfce7",
          border: `1px solid ${toast.type === "warn" ? "#fcd34d" : "#86efac"}`,
          color: toast.type === "warn" ? "#92400e" : "#166534",
          padding: "12px 16px", borderRadius: "10px", fontSize: "13px", fontWeight: "600",
          boxShadow: "0 4px 16px rgba(0,0,0,0.12)", maxWidth: "400px",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          display: "flex", alignItems: "center", gap: "8px",
          animation: "slideIn 0.2s ease",
        }}>
          {toast.type === "warn"
            ? <AlertTriangle size={15} />
            : <CheckCircle size={15} />}
          {toast.msg}
        </div>
      )}

      {/* Toolbar */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ position: "relative", flex: "0 0 auto" }}>
          <Search size={14} color={C.muted} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }} />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search name, phone, email…"
            style={{ ...inputStyle, width: "230px", paddingLeft: "32px" }} />
        </div>
        <select value={stageFilter} onChange={e => { setStageFilter(e.target.value); setPage(1); }}
          style={{ ...selectStyle, width: "150px", flex: "0 0 auto" }}>
          <option value="">All Stages</option>
          {STAGES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        <select value={countryFilter} onChange={e => { setCountryFilter(e.target.value); setPage(1); }}
          style={{ ...selectStyle, width: "140px", flex: "0 0 auto" }}>
          <option value="">All Countries</option>
          {COUNTRIES.map(c => <option key={c.key} value={c.key}>{c.flag} {c.key}</option>)}
        </select>
        <select value={priorityFilter} onChange={e => { setPriorityFilter(e.target.value); setPage(1); }}
          style={{ ...selectStyle, width: "130px", flex: "0 0 auto" }}>
          <option value="">All Priority</option>
          {PRIORITIES.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
        <div style={{ flex: 1, display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "12px" }}>
          <span style={{ fontSize: "13px", color: C.muted }}>{filtered.length} result{filtered.length !== 1 ? "s" : ""}</span>
          {canAdd && (
            <button onClick={() => setShowAdd(true)}
              style={{ ...btnBase, background: C.navy, color: "#fff" }}>
              <Plus size={15} /> Add Applicant
            </button>
          )}
        </div>
      </div>

      {/* Stage quick filters */}
      <div style={{ display: "flex", gap: "6px", marginBottom: "16px", flexWrap: "wrap" }}>
        <button onClick={() => { setStageFilter(""); setPage(1); }} style={{
          padding: "5px 12px", borderRadius: "20px",
          border: `1.5px solid ${!stageFilter ? C.navy : C.border}`,
          background: !stageFilter ? C.navy : "#fff",
          color: !stageFilter ? "#fff" : C.muted,
          fontSize: "12px", fontWeight: "600", cursor: "pointer",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}>
          All ({applicants.length})
        </button>
        {STAGES.map(s => {
          const cnt = stageCounts[s.key] || 0;
          const active = stageFilter === s.key;
          return (
            <button key={s.key} onClick={() => { setStageFilter(active ? "" : s.key); setPage(1); }} style={{
              padding: "5px 12px", borderRadius: "20px",
              border: `1.5px solid ${active ? s.color : C.border}`,
              background: active ? s.bg : "#fff",
              color: active ? s.color : C.muted,
              fontSize: "12px", fontWeight: "600", cursor: "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}>
              {s.label} ({cnt})
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: C.offWhite }}>
            <tr>
              {["Applicant","Contact","Destination","Stage","Priority","Visa","Updated",""].map(h => (
                <th key={h} style={{ padding: "12px 14px", textAlign: "left", fontSize: "10px",
                  fontWeight: "700", color: C.muted, textTransform: "uppercase",
                  letterSpacing: "0.4px", borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(8)].map((_, i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
                  {[...Array(8)].map((_, j) => (
                    <td key={j} style={{ padding: "14px" }}>
                      <div style={{ height: "14px", borderRadius: "4px", background: C.border,
                        width: j === 0 ? "80%" : "60%", animation: "pulse 1.4s ease-in-out infinite" }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: "center", padding: "48px", color: C.muted, fontSize: "14px" }}>
                  {search || stageFilter || countryFilter || priorityFilter
                    ? "No applicants match your filters"
                    : "No applicants yet — add your first one"}
                </td>
              </tr>
            ) : (
              paged.map(a => {
                const stage   = STAGES.find(s => s.key === a.stage);
                const visa    = VISA_STATUSES.find(v => v.key === a.visa_status);
                const country = COUNTRIES.find(c => c.key === a.country);
                const prio    = PRIORITIES.find(p => p.key === a.priority);
                return (
                  <tr key={a.id}
                    onClick={() => setSelected(a)}
                    onMouseEnter={e => e.currentTarget.style.background = C.offWhite}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                    style={{ borderBottom: `1px solid ${C.border}`, cursor: "pointer", transition: "background 0.1s" }}>
                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div style={{ width: "32px", height: "32px", borderRadius: "50%",
                          background: C.navy, display: "flex", alignItems: "center",
                          justifyContent: "center", fontSize: "11px", fontWeight: "700",
                          color: "#fff", flexShrink: 0 }}>
                          {initials(a.name)}
                        </div>
                        <div>
                          <div style={{ fontSize: "13px", fontWeight: "600", color: C.navy }}>{a.name}</div>
                          {a.course && (
                            <div style={{ fontSize: "11px", color: C.muted, maxWidth: "140px",
                              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {a.course}
                            </div>
                          )}
                          {a.email && (
                            <div style={{ display: "flex", alignItems: "center", gap: "3px",
                              fontSize: "10px", color: "#16a34a", marginTop: "1px" }}>
                              <GraduationCap size={10} /> Portal
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      {a.phone && (
                        <div style={{ display: "flex", alignItems: "center", gap: "4px",
                          fontSize: "12px", color: C.muted }}>
                          <Phone size={11} /> {a.phone}
                        </div>
                      )}
                      {a.email && (
                        <div style={{ display: "flex", alignItems: "center", gap: "4px",
                          fontSize: "11px", color: C.muted, maxWidth: "130px",
                          overflow: "hidden", textOverflow: "ellipsis", marginTop: "2px" }}>
                          <Mail size={10} /> {a.email}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "12px 14px", fontSize: "13px", color: C.navy, whiteSpace: "nowrap" }}>
                      {country?.flag} {a.country || "—"}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      {stage ? <Badge color={stage.color} bg={stage.bg}>{stage.label}</Badge> : "—"}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      {prio?.key !== "none" && prio
                        ? <Badge color={prio.color} bg={C.offWhite}>{prio.label}</Badge>
                        : <span style={{ color: C.muted, fontSize: "12px" }}>—</span>}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      {visa?.key
                        ? <Badge color={visa.color || C.muted} bg={C.offWhite}>{visa.label}</Badge>
                        : <span style={{ color: C.muted, fontSize: "12px" }}>—</span>}
                    </td>
                    <td style={{ padding: "12px 14px", fontSize: "11px", color: C.muted, whiteSpace: "nowrap" }}>
                      {relTime(a.updated_at)}
                    </td>
                    <td style={{ padding: "12px 14px" }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: "flex", gap: "5px" }}>
                        {canEdit && (
                          <button onClick={() => setEditing(a)}
                            style={{ padding: "5px 10px", background: "transparent",
                              border: `1px solid ${C.border}`, borderRadius: "6px", cursor: "pointer",
                              display: "flex", alignItems: "center", gap: "4px",
                              fontSize: "11px", color: C.navy, fontFamily: "inherit" }}>
                            <Edit2 size={11} /> Edit
                          </button>
                        )}
                        {canDelete && (
                          <button onClick={() => handleDelete(a.id)}
                            style={{ padding: "5px 8px", background: "transparent",
                              border: "1px solid #fecaca", borderRadius: "6px", cursor: "pointer",
                              display: "flex", alignItems: "center",
                              color: C.danger, fontFamily: "inherit" }}>
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", gap: "6px", marginTop: "16px" }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            style={{ ...btnBase, padding: "6px 12px", background: "transparent",
              border: `1.5px solid ${C.border}`, color: C.navy, opacity: page === 1 ? 0.4 : 1 }}>
            <ArrowLeft size={14} />
          </button>
          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
            const pg = totalPages <= 7 ? i + 1 : page <= 4 ? i + 1 : page >= totalPages - 3 ? totalPages - 6 + i : page - 3 + i;
            return (
              <button key={pg} onClick={() => setPage(pg)} style={{
                width: "34px", height: "34px",
                border: `1.5px solid ${page === pg ? C.navy : C.border}`,
                borderRadius: "8px", background: page === pg ? C.navy : "#fff",
                color: page === pg ? "#fff" : C.navy, cursor: "pointer",
                fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "600", fontSize: "13px",
              }}>{pg}</button>
            );
          })}
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            style={{ ...btnBase, padding: "6px 12px", background: "transparent",
              border: `1.5px solid ${C.border}`, color: C.navy, opacity: page === totalPages ? 0.4 : 1 }}>
            <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* Add modal */}
      {showAdd && (
        <div onClick={e => e.target === e.currentTarget && setShowAdd(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", width: "100%", maxWidth: "680px",
            maxHeight: "90vh", overflow: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "20px 24px 16px", borderBottom: `1px solid ${C.border}`,
              position: "sticky", top: 0, background: "#fff" }}>
              <div style={{ fontSize: "18px", fontWeight: "800", color: C.navy }}>Add New Applicant</div>
              <button onClick={() => setShowAdd(false)}
                style={{ background: "none", border: "none", cursor: "pointer",
                  color: C.muted, display: "flex" }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: "22px 24px" }}>
              <ApplicantForm onSave={handleSave} onClose={() => setShowAdd(false)}
                saving={saving || creatingAccount} />
            </div>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editing && (
        <div onClick={e => e.target === e.currentTarget && setEditing(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", width: "100%", maxWidth: "680px",
            maxHeight: "90vh", overflow: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "20px 24px 16px", borderBottom: `1px solid ${C.border}`,
              position: "sticky", top: 0, background: "#fff" }}>
              <div style={{ fontSize: "18px", fontWeight: "800", color: C.navy }}>Edit Applicant</div>
              <button onClick={() => setEditing(null)}
                style={{ background: "none", border: "none", cursor: "pointer",
                  color: C.muted, display: "flex" }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: "22px 24px" }}>
              <ApplicantForm initial={editing} onSave={handleSave}
                onClose={() => setEditing(null)} saving={saving} />
            </div>
          </div>
        </div>
      )}

      {/* Profile popup */}
      {selected && !editing && (
        <StudentProfileModal
          applicant={selected}
          onClose={() => setSelected(null)}
          onEdit={() => { setEditing(selected); setSelected(null); }}
          canEdit={canEdit}
          canDelete={canDelete}
          onDelete={() => handleDelete(selected.id)}
          onStageChange={handleStageChange}
          currentUser={user}
        />
      )}

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes slideIn { from{opacity:0;transform:translateX(20px)} to{opacity:1;transform:translateX(0)} }
      `}</style>
    </div>
  );
}