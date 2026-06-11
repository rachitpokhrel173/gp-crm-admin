import { useState, useMemo } from "react";
import { C, STAGES, COUNTRIES, DOCS_REQUIRED } from "./constants";
import { insertApplicant } from "./supabase";

// ─── SHARED HELPERS ───────────────────────────────────────────────────────────

function Card({ children, style = {} }) {
  return (
    <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, padding: "24px", ...style }}>
      {children}
    </div>
  );
}

const INPUT = {
  width: "100%", padding: "9px 12px", border: `1.5px solid ${C.border}`,
  borderRadius: "8px", fontSize: "13px", fontFamily: "'Plus Jakarta Sans', sans-serif",
  color: C.navy, outline: "none", boxSizing: "border-box", background: "#fff",
};

function initials(name = "") {
  return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

// Stable avatar colours per name
const AVATAR_PALETTES = [
  { bg: "#e0e7ff", fg: "#3730a3" }, { bg: "#dcfce7", fg: "#166534" },
  { bg: "#fef3c7", fg: "#92400e" }, { bg: "#fce7f3", fg: "#9d174d" },
  { bg: "#e0f2fe", fg: "#075985" }, { bg: "#f3e8ff", fg: "#6b21a8" },
];
function avatarStyle(name = "") {
  const idx = (name.charCodeAt(0) || 0) % AVATAR_PALETTES.length;
  return AVATAR_PALETTES[idx];
}

// ─── STUDENTS PAGE ────────────────────────────────────────────────────────────

const MOCK_STUDENTS = [
  {
    id: 1, name: "Anisha Karki", phone: "9841005005", email: "anisha.karki@gmail.com",
    country: "Japan", course: "Japanese Language", stage: "abroad",
    visa_status: "approved", intake: "Apr 2026", counselor: "Anita Karki",
    enrolled_date: "2025-10-15", departed_date: "2026-03-28",
    university: "Sojobashi Language School, Osaka",
    emergency_contact: "Ramesh Karki · 9841111001",
    notes: "Doing very well. Sent first progress update in March.",
    docs: { passport: true, academic: true, bank_statement: true, sop: true, visa: true, insurance: true },
    timeline: [
      { text: "Enrolled as student", date: "Oct 2025", done: true },
      { text: "Visa approved", date: "Feb 2026", done: true },
      { text: "Departed for Japan", date: "Mar 28, 2026", done: true },
      { text: "6-month check-in", date: "Sep 2026", done: false },
    ],
  },
  {
    id: 2, name: "Puja Shrestha", phone: "9841003003", email: "puja.shrestha@gmail.com",
    country: "UK", course: "Nursing (BSc)", stage: "class",
    visa_status: "submitted", intake: "Sep 2026", counselor: "Anita Karki",
    enrolled_date: "2026-01-10", departed_date: null,
    university: "University of Nottingham, UK",
    emergency_contact: "Binod Shrestha · 9841222002",
    notes: "Visa submitted March 2026. Awaiting decision. Has confirmed accommodation.",
    docs: { passport: true, academic: true, bank_statement: true, sop: true, visa: false, insurance: false },
    timeline: [
      { text: "Enrolled as student", date: "Jan 2026", done: true },
      { text: "Documents compiled", date: "Feb 2026", done: true },
      { text: "Visa application submitted", date: "Mar 2026", done: true },
      { text: "Visa decision", date: "Pending", done: false },
      { text: "Departure", date: "Aug 2026", done: false },
    ],
  },
  {
    id: 3, name: "Manisha Tamang", phone: "9841007007", email: "manisha.tamang@gmail.com",
    country: "Canada", course: "Nursing (RN Bridge)", stage: "class",
    visa_status: "preparing", intake: "Sep 2026", counselor: "Anita Karki",
    enrolled_date: "2026-02-20", departed_date: null,
    university: "Humber College, Toronto",
    emergency_contact: "Suman Tamang · 9841333003",
    notes: "IELTS score: 7.0. Bank statement being prepared. Strong candidate.",
    docs: { passport: true, academic: false, bank_statement: false, sop: false, visa: false, insurance: false },
    timeline: [
      { text: "Enrolled as student", date: "Feb 2026", done: true },
      { text: "IELTS completed (7.0)", date: "Mar 2026", done: true },
      { text: "Bank statement preparation", date: "In progress", done: false },
      { text: "Visa application", date: "May 2026", done: false },
      { text: "Departure", date: "Aug 2026", done: false },
    ],
  },
];

const VISA_STATUS_META = {
  approved:   { label: "Approved",   color: "#16a34a", bg: "#dcfce7" },
  submitted:  { label: "Submitted",  color: "#3b82f6", bg: "#dbeafe" },
  preparing:  { label: "Preparing",  color: "#d97706", bg: "#fef3c7" },
  rejected:   { label: "Rejected",   color: "#ef4444", bg: "#fef2f2" },
  processing: { label: "Processing", color: "#8b5cf6", bg: "#ede9fe" },
};

const DOC_LABELS = {
  passport: "Passport", academic: "Academics", bank_statement: "Bank Stmt",
  sop: "SOP", visa: "Visa", insurance: "Insurance",
};

export function StudentsPage({ user }) {
  const [students, setStudents] = useState(MOCK_STUDENTS);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all"); // all | class | abroad
  const [countryFilter, setCountryFilter] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  const [editingNotes, setEditingNotes] = useState({}); // id -> draft
  const [toast, setToast] = useState(null);
  const [sortBy, setSortBy] = useState("name"); // name | intake | country

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  const filtered = useMemo(() => {
    let list = [...students];
    if (stageFilter !== "all") list = list.filter(s => s.stage === stageFilter);
    if (countryFilter !== "all") list = list.filter(s => s.country === countryFilter);
    const q = search.toLowerCase();
    if (q) list = list.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.phone.includes(q) ||
      s.country.toLowerCase().includes(q) ||
      s.course.toLowerCase().includes(q) ||
      s.counselor.toLowerCase().includes(q) ||
      (s.university || "").toLowerCase().includes(q)
    );
    if (sortBy === "intake") list.sort((a, b) => (a.intake > b.intake ? 1 : -1));
    else if (sortBy === "country") list.sort((a, b) => a.country.localeCompare(b.country));
    else list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [students, search, stageFilter, countryFilter, sortBy]);

  // Stats
  const abroad = students.filter(s => s.stage === "abroad");
  const inClass = students.filter(s => s.stage === "class");
  const visaApproved = students.filter(s => s.visa_status === "approved");
  const uniqueCountries = [...new Set(students.map(s => s.country))];

  function saveNotes(id) {
    const text = editingNotes[id];
    if (text === undefined) return;
    setStudents(arr => arr.map(s => s.id === id ? { ...s, notes: text } : s));
    setEditingNotes(n => { const copy = { ...n }; delete copy[id]; return copy; });
    showToast("Notes saved");
  }

  function updateVisaStatus(id, status) {
    setStudents(arr => arr.map(s => s.id === id ? { ...s, visa_status: status } : s));
    showToast("Visa status updated");
  }

  function updateStage(id, stage) {
    setStudents(arr => arr.map(s => s.id === id ? { ...s, stage } : s));
    showToast("Stage updated");
  }

  function markTimelineDone(studentId, timelineIdx) {
    setStudents(arr => arr.map(s => {
      if (s.id !== studentId) return s;
      const timeline = s.timeline.map((t, i) => i === timelineIdx ? { ...t, done: !t.done } : t);
      return { ...s, timeline };
    }));
  }

  function toggleDoc(studentId, docKey) {
    setStudents(arr => arr.map(s => {
      if (s.id !== studentId) return s;
      return { ...s, docs: { ...s.docs, [docKey]: !s.docs[docKey] } };
    }));
  }

  const tabBtn = (active) => ({
    padding: "8px 16px", border: `1.5px solid ${active ? C.navy : C.border}`,
    borderRadius: "8px", background: active ? C.navy : "#fff",
    color: active ? "#fff" : C.muted, fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: "12px", fontWeight: "600", cursor: "pointer",
  });

  const countryOptions = ["all", ...uniqueCountries];

  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>

      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", bottom: "24px", right: "24px", zIndex: 999,
          background: "#1a6b3c", color: "#fff", padding: "11px 20px",
          borderRadius: "10px", fontSize: "13px", fontWeight: "600",
          boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
        }}>{toast}</div>
      )}

      {/* ── Stat cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "14px", marginBottom: "22px" }}>
        {[
          { label: "Total Students", value: students.length, sub: "Class & Abroad", color: C.navy },
          { label: "Currently Abroad", value: abroad.length, sub: `${abroad.map(s=>s.country).join(", ") || "—"}`, color: "#16a34a" },
          { label: "In Class / Enrolled", value: inClass.length, sub: "Preparing to depart", color: "#7c3aed" },
          { label: "Destinations", value: uniqueCountries.length, sub: uniqueCountries.join(" · "), color: C.gold },
        ].map((s, i) => (
          <div key={i} style={{ background: "#fff", borderRadius: "12px", border: `1px solid ${C.border}`, padding: "16px 20px" }}>
            <div style={{ fontSize: "28px", fontWeight: "800", color: s.color }}>{s.value}</div>
            <div style={{ fontSize: "13px", fontWeight: "600", color: C.navy, marginTop: "3px" }}>{s.label}</div>
            <div style={{ fontSize: "11px", color: C.muted, marginTop: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* ── Stage tabs ── */}
      <div style={{ display: "flex", gap: "6px", marginBottom: "16px" }}>
        {[["all", "All Students"], ["class", "In Class"], ["abroad", "Abroad"]].map(([key, label]) => (
          <button key={key} onClick={() => setStageFilter(key)} style={tabBtn(stageFilter === key)}>{label}</button>
        ))}
        <div style={{ marginLeft: "auto", display: "flex", gap: "6px" }}>
          {/* Country filter */}
          <select
            value={countryFilter}
            onChange={e => setCountryFilter(e.target.value)}
            style={{ ...INPUT, width: "auto", padding: "8px 12px", fontSize: "12px", cursor: "pointer" }}
          >
            <option value="all">All Countries</option>
            {uniqueCountries.map(c => {
              const meta = COUNTRIES.find(x => x.key === c);
              return <option key={c} value={c}>{meta?.flag} {c}</option>;
            })}
          </select>
          {/* Sort */}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            style={{ ...INPUT, width: "auto", padding: "8px 12px", fontSize: "12px", cursor: "pointer" }}
          >
            <option value="name">Sort: Name</option>
            <option value="intake">Sort: Intake</option>
            <option value="country">Sort: Country</option>
          </select>
        </div>
      </div>

      {/* ── Search ── */}
      <div style={{ position: "relative", marginBottom: "16px" }}>
        <span style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: C.muted, fontSize: "14px" }}>🔍</span>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, phone, course, university, counselor…"
          style={{ ...INPUT, paddingLeft: "34px" }}
        />
      </div>

      {/* ── Count ── */}
      <div style={{ fontSize: "13px", color: C.muted, marginBottom: "12px" }}>
        {filtered.length} student{filtered.length !== 1 ? "s" : ""} · {filtered.filter(s => s.stage === "abroad").length} abroad · {filtered.filter(s => s.stage === "class").length} in class
      </div>

      {/* ── Student cards ── */}
      {filtered.length === 0 ? (
        <Card style={{ textAlign: "center", padding: "48px 24px" }}>
          <div style={{ fontSize: "32px", marginBottom: "10px" }}>🎓</div>
          <div style={{ fontSize: "15px", fontWeight: "700", color: C.navy, marginBottom: "6px" }}>No students found</div>
          <div style={{ fontSize: "13px", color: C.muted }}>Try adjusting your search or filters.</div>
        </Card>
      ) : (
        <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, overflow: "hidden" }}>
          {filtered.map((s, i) => {
            const av = avatarStyle(s.name);
            const stage = STAGES.find(st => st.key === s.stage);
            const country = COUNTRIES.find(c => c.key === s.country);
            const visa = VISA_STATUS_META[s.visa_status];
            const isExpanded = expandedId === s.id;
            const docKeys = Object.keys(DOC_LABELS);
            const docsComplete = docKeys.filter(k => s.docs?.[k]).length;
            const docsPct = Math.round((docsComplete / docKeys.length) * 100);

            return (
              <div key={s.id} style={{ borderBottom: i < filtered.length - 1 ? `1px solid ${C.border}` : "none" }}>

                {/* ── Row ── */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : s.id)}
                  style={{
                    display: "flex", alignItems: "center", gap: "14px",
                    padding: "16px 20px", cursor: "pointer",
                    background: isExpanded ? C.offWhite : "transparent",
                    transition: "background 0.1s",
                  }}
                  onMouseEnter={e => { if (!isExpanded) e.currentTarget.style.background = "#fafaf8"; }}
                  onMouseLeave={e => { if (!isExpanded) e.currentTarget.style.background = "transparent"; }}
                >
                  {/* Avatar */}
                  <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: av.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", fontWeight: "700", color: av.fg, flexShrink: 0 }}>
                    {initials(s.name)}
                  </div>

                  {/* Name + course */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy }}>{s.name}</div>
                    <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
                      <span>📞 {s.phone}</span>
                      <span>{country?.flag} {s.country}</span>
                      <span>📚 {s.course}</span>
                    </div>
                  </div>

                  {/* University */}
                  <div style={{ width: "200px", fontSize: "12px", color: C.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flexShrink: 0 }}>
                    🏫 {s.university}
                  </div>

                  {/* Intake */}
                  <div style={{ width: "80px", fontSize: "12px", color: C.muted, textAlign: "center", flexShrink: 0 }}>
                    <div style={{ fontWeight: "600", color: C.navy }}>Intake</div>
                    <div>{s.intake}</div>
                  </div>

                  {/* Docs progress */}
                  <div style={{ width: "80px", flexShrink: 0 }}>
                    <div style={{ fontSize: "11px", color: C.muted, marginBottom: "4px", textAlign: "center" }}>Docs {docsComplete}/{docKeys.length}</div>
                    <div style={{ height: "6px", background: C.offWhite, borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${docsPct}%`, background: docsPct === 100 ? "#16a34a" : docsPct >= 60 ? C.gold : "#f59e0b", borderRadius: "3px", transition: "width 0.3s" }} />
                    </div>
                  </div>

                  {/* Stage badge */}
                  <span style={{ fontSize: "11px", fontWeight: "700", padding: "3px 10px", borderRadius: "20px", background: stage?.bg, color: stage?.color, flexShrink: 0 }}>
                    {stage?.label}
                  </span>

                  {/* Visa badge */}
                  {visa && (
                    <span style={{ fontSize: "11px", fontWeight: "600", padding: "3px 10px", borderRadius: "20px", background: visa.bg, color: visa.color, flexShrink: 0 }}>
                      {visa.label}
                    </span>
                  )}

                  <span style={{ color: C.muted, fontSize: "12px", flexShrink: 0 }}>{isExpanded ? "▲" : "▼"}</span>
                </div>

                {/* ── Expanded panel ── */}
                {isExpanded && (
                  <div style={{ background: C.offWhite, borderTop: `1px solid ${C.border}`, padding: "22px 24px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "20px" }}>

                      {/* Col 1: Contact + Quick Edit */}
                      <div>
                        <div style={{ fontSize: "11px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>Student Details</div>
                        <div style={{ background: "#fff", borderRadius: "10px", border: `1px solid ${C.border}`, padding: "14px 16px", marginBottom: "14px" }}>
                          {[
                            ["Phone", s.phone],
                            ["Email", s.email || "—"],
                            ["University", s.university || "—"],
                            ["Counselor", s.counselor],
                            ["Enrolled", s.enrolled_date || "—"],
                            ["Departed", s.departed_date || "Not yet"],
                            ["Emergency", s.emergency_contact || "—"],
                          ].map(([label, val]) => (
                            <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${C.border}`, fontSize: "12px" }}>
                              <span style={{ color: C.muted }}>{label}</span>
                              <span style={{ fontWeight: "600", color: C.navy, textAlign: "right", maxWidth: "170px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{val}</span>
                            </div>
                          ))}
                        </div>

                        {/* Quick-edit stage + visa */}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                          <div>
                            <div style={{ fontSize: "11px", fontWeight: "700", color: C.muted, marginBottom: "4px", textTransform: "uppercase" }}>Stage</div>
                            <select
                              value={s.stage}
                              onChange={e => updateStage(s.id, e.target.value)}
                              style={{ ...INPUT, fontSize: "12px", padding: "7px 10px" }}
                            >
                              {STAGES.filter(st => ["class", "abroad"].includes(st.key)).map(st => (
                                <option key={st.key} value={st.key}>{st.label}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <div style={{ fontSize: "11px", fontWeight: "700", color: C.muted, marginBottom: "4px", textTransform: "uppercase" }}>Visa</div>
                            <select
                              value={s.visa_status || ""}
                              onChange={e => updateVisaStatus(s.id, e.target.value)}
                              style={{ ...INPUT, fontSize: "12px", padding: "7px 10px" }}
                            >
                              {Object.entries(VISA_STATUS_META).map(([k, v]) => (
                                <option key={k} value={k}>{v.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Col 2: Document checklist + Notes */}
                      <div>
                        <div style={{ fontSize: "11px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>Documents</div>
                        <div style={{ background: "#fff", borderRadius: "10px", border: `1px solid ${C.border}`, padding: "12px 16px", marginBottom: "14px" }}>
                          {/* Progress bar */}
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                            <span style={{ fontSize: "12px", color: C.muted }}>Completion</span>
                            <span style={{ fontSize: "12px", fontWeight: "700", color: docsPct === 100 ? "#16a34a" : C.navy }}>{docsPct}%</span>
                          </div>
                          <div style={{ height: "6px", background: C.offWhite, borderRadius: "3px", marginBottom: "14px", overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${docsPct}%`, background: docsPct === 100 ? "#16a34a" : C.gold, borderRadius: "3px", transition: "width 0.3s" }} />
                          </div>
                          {docKeys.map(key => (
                            <div
                              key={key}
                              onClick={() => toggleDoc(s.id, key)}
                              style={{ display: "flex", alignItems: "center", gap: "10px", padding: "6px 0", borderBottom: `1px solid ${C.border}`, cursor: "pointer" }}
                            >
                              <span style={{ fontSize: "16px" }}>{s.docs?.[key] ? "✅" : "❌"}</span>
                              <span style={{ fontSize: "13px", color: s.docs?.[key] ? C.navy : C.muted, fontWeight: s.docs?.[key] ? "600" : "400" }}>
                                {DOC_LABELS[key]}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div style={{ fontSize: "11px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "6px" }}>Notes</div>
                        <textarea
                          style={{ ...INPUT, resize: "vertical", minHeight: "68px", fontSize: "12px" }}
                          value={editingNotes[s.id] !== undefined ? editingNotes[s.id] : (s.notes || "")}
                          onChange={e => setEditingNotes(n => ({ ...n, [s.id]: e.target.value }))}
                          placeholder="Add notes about this student…"
                        />
                        {editingNotes[s.id] !== undefined && (
                          <button
                            onClick={() => saveNotes(s.id)}
                            style={{ marginTop: "6px", padding: "7px 14px", background: C.navy, color: "#fff", border: "none", borderRadius: "7px", cursor: "pointer", fontSize: "12px", fontWeight: "700", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                          >
                            Save Notes
                          </button>
                        )}
                      </div>

                      {/* Col 3: Journey Timeline */}
                      <div>
                        <div style={{ fontSize: "11px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>Journey Timeline</div>
                        <div style={{ background: "#fff", borderRadius: "10px", border: `1px solid ${C.border}`, padding: "14px 16px" }}>
                          {(s.timeline || []).map((t, idx) => (
                            <div
                              key={idx}
                              onClick={() => markTimelineDone(s.id, idx)}
                              style={{ display: "flex", gap: "12px", marginBottom: idx < s.timeline.length - 1 ? "12px" : 0, cursor: "pointer" }}
                            >
                              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                                <div style={{
                                  width: "12px", height: "12px", borderRadius: "50%",
                                  background: t.done ? "#16a34a" : C.border,
                                  border: t.done ? "none" : `2px solid ${C.muted}`,
                                  flexShrink: 0, marginTop: "2px", transition: "background 0.15s",
                                }} />
                                {idx < s.timeline.length - 1 && (
                                  <div style={{ width: "2px", flex: 1, background: t.done ? "#16a34a44" : C.border }} />
                                )}
                              </div>
                              <div style={{ paddingBottom: idx < s.timeline.length - 1 ? "10px" : 0 }}>
                                <div style={{ fontSize: "13px", fontWeight: "600", color: t.done ? C.navy : C.muted }}>{t.text}</div>
                                <div style={{ fontSize: "11px", color: t.done ? "#16a34a" : C.muted, marginTop: "1px", fontWeight: t.done ? "600" : "400" }}>{t.date}</div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Departure status callout */}
                        {s.stage === "abroad" && s.departed_date && (
                          <div style={{ marginTop: "12px", background: "#dcfce7", borderRadius: "10px", padding: "12px 14px", border: "1px solid #bbf7d0" }}>
                            <div style={{ fontSize: "12px", fontWeight: "700", color: "#16a34a", marginBottom: "2px" }}>✈️ Currently Abroad</div>
                            <div style={{ fontSize: "12px", color: "#166534" }}>Departed {s.departed_date} · {s.university}</div>
                          </div>
                        )}
                        {s.stage === "class" && (
                          <div style={{ marginTop: "12px", background: "#ede9fe", borderRadius: "10px", padding: "12px 14px", border: "1px solid #c4b5fd" }}>
                            <div style={{ fontSize: "12px", fontWeight: "700", color: "#7c3aed", marginBottom: "2px" }}>🏫 Preparing for Departure</div>
                            <div style={{ fontSize: "12px", color: "#4c1d95" }}>Intake: {s.intake} · {s.university}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── VISITORS (Walk-ins) — FULLY ENHANCED ────────────────────────────────────

const COUNSELORS = ["Binod Rai", "Kamala Poudel", "Anita Karki", "Suresh Bista", "Rajan Thapa"];
const PURPOSES = ["Inquiry", "Info", "Follow-up", "Document Drop", "Payment", "Complaint", "Other"];
const PRIORITY_META = {
  hot:    { label: "🔴 Hot",    color: "#ef4444", bg: "#fef2f2" },
  warm:   { label: "🟠 Warm",   color: "#f59e0b", bg: "#fef3c7" },
  cold:   { label: "🔵 Cold",   color: "#3b82f6", bg: "#dbeafe" },
};

const INITIAL_VISITORS = [
  {
    id: 1, name: "Suraj Lama", phone: "9841009001", interest: "Canada", course: "Nursing",
    purpose: "Inquiry", date: "2026-06-09", time: "10:30 AM",
    handled_by: "Binod Rai", converted: false, priority: "hot",
    notes: "Very motivated. Has a cousin who studied through us. Budget ready.",
    timeline: [
      { text: "Walk-in logged", time: "10:30 AM", done: true },
      { text: "Initial counseling done", time: "11:05 AM", done: true },
      { text: "Follow-up call scheduled for Jun 13", time: "Pending", done: false },
    ],
  },
  {
    id: 2, name: "Kabita Gurung", phone: "9841009002", interest: "UK", course: "IELTS",
    purpose: "Info", date: "2026-06-09", time: "11:00 AM",
    handled_by: "Binod Rai", converted: false, priority: "warm",
    notes: "Wants to know UK student visa requirements. Mentioned she has a band 6 IELTS already.",
    timeline: [
      { text: "Walk-in logged", time: "11:00 AM", done: true },
      { text: "Documents checklist shared", time: "11:25 AM", done: false },
    ],
  },
  {
    id: 3, name: "Prem Thapa", phone: "9841009003", interest: "Japan", course: "Japanese Language",
    purpose: "Inquiry", date: "2026-06-08", time: "2:30 PM",
    handled_by: "Kamala Poudel", converted: true, priority: "warm",
    notes: "Already has JLPT N5. Very committed. Converted to applicant same day.",
    timeline: [
      { text: "Walk-in logged", time: "2:30 PM", done: true },
      { text: "Counseling session completed", time: "3:00 PM", done: true },
      { text: "Converted to applicant", time: "3:45 PM", done: true },
    ],
  },
];

const EMPTY_FORM = {
  name: "", phone: "", email: "", interest: "Canada", course: "", purpose: "Inquiry",
  date: "2026-06-11", time: "", handled_by: "Binod Rai", priority: "warm", notes: "",
};

export function VisitorsPage({ user, onNavigate }) {
  const [visitors, setVisitors] = useState(INITIAL_VISITORS);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [expandedId, setExpandedId] = useState(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");     // all | pending | converted
  const [filterPriority, setFilterPriority] = useState("all"); // all | hot | warm | cold
  const [activeTab, setActiveTab] = useState("today");         // today | week | all
  const [newNote, setNewNote] = useState({});                  // id -> draft string
  const [toast, setToast] = useState(null);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  }

  // ── Derived lists ──────────────────────────────────────────────────────────
  const TODAY = "2026-06-11";
  const filtered = useMemo(() => {
    let list = [...visitors];

    // Tab
    if (activeTab === "today") list = list.filter(v => v.date === TODAY);
    else if (activeTab === "week") list = list.filter(v => v.date >= "2026-06-05" && v.date <= TODAY);

    // Status
    if (filterStatus === "pending") list = list.filter(v => !v.converted);
    else if (filterStatus === "converted") list = list.filter(v => v.converted);

    // Priority
    if (filterPriority !== "all") list = list.filter(v => v.priority === filterPriority);

    // Search
    const q = search.toLowerCase();
    if (q) list = list.filter(v =>
      v.name.toLowerCase().includes(q) ||
      v.phone.includes(q) ||
      (v.interest || "").toLowerCase().includes(q) ||
      (v.course || "").toLowerCase().includes(q) ||
      (v.handled_by || "").toLowerCase().includes(q)
    );

    return list;
  }, [visitors, activeTab, filterStatus, filterPriority, search]);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const todayAll   = visitors.filter(v => v.date === TODAY);
  const weekAll    = visitors.filter(v => v.date >= "2026-06-05" && v.date <= TODAY);
  const pending    = visitors.filter(v => !v.converted);
  const convRate   = weekAll.length ? Math.round(weekAll.filter(v => v.converted).length / weekAll.length * 100) : 0;

  // ── Actions ────────────────────────────────────────────────────────────────
  function handleAdd(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    const id = Date.now();
    setVisitors(arr => [
      {
        ...form,
        id,
        converted: false,
        timeline: [{ text: "Walk-in logged", time: form.time || "—", done: true }],
      },
      ...arr,
    ]);
    setShowAdd(false);
    setForm(EMPTY_FORM);
    showToast(`${form.name} logged as walk-in`);
  }

  async function handleConvert(id) {
    const v = visitors.find(x => x.id === id);
    if (!v) return;
    setVisitors(arr => arr.map(vis => {
      if (vis.id !== id) return vis;
      return {
        ...vis, converted: true,
        timeline: [
          ...vis.timeline,
          { text: "Converted to applicant", time: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }), done: true },
        ],
      };
    }));
    try {
      await insertApplicant({
        name: v.name, phone: v.phone, email: v.email || "",
        country: v.interest || "",
        course: v.course || "", stage: "inquiring", priority: v.priority || "warm",
        source: "Walk-in", notes: v.notes || "", created_at: new Date().toISOString(),
      });
    } catch (err) {
      console.warn("Supabase insert failed (offline?):", err);
    }
    showToast(`${v.name} converted → Applicants ✓`);
    setTimeout(() => { if (onNavigate) onNavigate("applicants"); }, 900);
  }

  function handleDelete(id) {
    if (!window.confirm("Delete this walk-in record?")) return;
    setVisitors(arr => arr.filter(v => v.id !== id));
    if (expandedId === id) setExpandedId(null);
    showToast("Walk-in deleted", "danger");
  }

  function handleUpdateNotes(id, text) {
    setVisitors(arr => arr.map(v => v.id === id ? { ...v, notes: text } : v));
  }

  function handleAddNote(id) {
    const text = (newNote[id] || "").trim();
    if (!text) return;
    setVisitors(arr => arr.map(v => {
      if (v.id !== id) return v;
      return {
        ...v,
        timeline: [
          ...v.timeline,
          { text, time: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }), done: true },
        ],
      };
    }));
    setNewNote(n => ({ ...n, [id]: "" }));
  }

  function handleScheduleFollowup(id) {
    const date = window.prompt("Follow-up note (e.g. 'Call on Jun 15 at 10AM'):");
    if (!date) return;
    setVisitors(arr => arr.map(v => {
      if (v.id !== id) return v;
      return {
        ...v,
        timeline: [...v.timeline, { text: date, time: "Scheduled", done: false }],
      };
    }));
    showToast("Follow-up scheduled");
  }

  // ── Styles ─────────────────────────────────────────────────────────────────
  const tabBtnStyle = (active) => ({
    padding: "8px 16px", border: `1.5px solid ${active ? C.navy : C.border}`,
    borderRadius: "8px", background: active ? C.navy : "#fff",
    color: active ? "#fff" : C.muted, fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: "12px", fontWeight: "600", cursor: "pointer",
  });

  const chipStyle = (active, color) => ({
    padding: "6px 14px", border: `1.5px solid ${active ? color : C.border}`,
    borderRadius: "20px", background: active ? color + "18" : "#fff",
    color: active ? color : C.muted, fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: "12px", fontWeight: "600", cursor: "pointer",
  });

  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>

      {/* ── Toast ── */}
      {toast && (
        <div style={{
          position: "fixed", bottom: "24px", right: "24px", zIndex: 999,
          background: toast.type === "danger" ? C.danger : "#1a6b3c",
          color: "#fff", padding: "11px 20px", borderRadius: "10px",
          fontSize: "13px", fontWeight: "600", boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
        }}>
          {toast.msg}
        </div>
      )}

      {/* ── Stat cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "14px", marginBottom: "22px" }}>
        {[
          { label: "Today's Walk-ins", value: todayAll.length,                            sub: `${todayAll.filter(v=>v.converted).length} converted`, color: C.navy },
          { label: "Pending Follow-up", value: pending.length,                            sub: "Need attention",  color: C.warning },
          { label: "This Week",         value: weekAll.length,                            sub: `${weekAll.filter(v=>v.converted).length} converted`, color: "#7c3aed" },
          { label: "Conversion Rate",   value: `${convRate}%`,                            sub: "Week average",   color: "#16a34a" },
        ].map((s, i) => (
          <div key={i} style={{ background: "#fff", borderRadius: "12px", border: `1px solid ${C.border}`, padding: "16px 20px" }}>
            <div style={{ fontSize: "26px", fontWeight: "800", color: s.color }}>{s.value}</div>
            <div style={{ fontSize: "13px", fontWeight: "600", color: C.navy, marginTop: "3px" }}>{s.label}</div>
            <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px" }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: "flex", gap: "6px", marginBottom: "16px" }}>
        {[["today", "Today"], ["week", "This Week"], ["all", "All Time"]].map(([key, label]) => (
          <button key={key} onClick={() => setActiveTab(key)} style={tabBtnStyle(activeTab === key)}>
            {label}
          </button>
        ))}
      </div>

      {/* ── Toolbar ── */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px", flexWrap: "wrap" }}>
        {/* Search */}
        <div style={{ position: "relative", flex: "1 1 200px" }}>
          <span style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)", color: C.muted, fontSize: "14px" }}>🔍</span>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, phone, destination, counselor…"
            style={{ ...INPUT, paddingLeft: "32px" }}
          />
        </div>

        {/* Status filter */}
        <div style={{ display: "flex", gap: "5px" }}>
          {[["all", "All", C.navy], ["pending", "Pending", C.warning], ["converted", "Converted", "#16a34a"]].map(([key, label, color]) => (
            <button key={key} onClick={() => setFilterStatus(key)} style={chipStyle(filterStatus === key, color)}>
              {label}
            </button>
          ))}
        </div>

        {/* Priority filter */}
        <div style={{ display: "flex", gap: "5px" }}>
          {Object.entries(PRIORITY_META).map(([key, meta]) => (
            <button key={key} onClick={() => setFilterPriority(filterPriority === key ? "all" : key)} style={chipStyle(filterPriority === key, meta.color)}>
              {meta.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowAdd(v => !v)}
          style={{ padding: "9px 18px", background: showAdd ? "#6b7280" : C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px", whiteSpace: "nowrap" }}
        >
          {showAdd ? "✕ Cancel" : "+ Log Walk-in"}
        </button>
      </div>

      {/* ── Add form ── */}
      {showAdd && (
        <Card style={{ marginBottom: "18px" }}>
          <div style={{ fontSize: "15px", fontWeight: "700", color: C.navy, marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={C.navy} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
            New Walk-in
          </div>
          <form onSubmit={handleAdd}>

            {/* Row 1: Name, Phone, Email */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "12px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  Full Name <span style={{ color: C.danger }}>*</span>
                </label>
                <input required style={INPUT} value={form.name} onChange={e => set("name", e.target.value)} placeholder="Ram Bahadur Thapa" />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.88 11.5a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.99 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                  Phone <span style={{ color: C.danger }}>*</span>
                </label>
                <input required style={INPUT} value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="984XXXXXXX" />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                  Email
                </label>
                <input type="email" style={INPUT} value={form.email} onChange={e => set("email", e.target.value)} placeholder="ram@example.com" />
              </div>
            </div>

            {/* Row 2: Destination, Course, Purpose */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "12px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                  Destination
                </label>
                <select style={INPUT} value={form.interest} onChange={e => set("interest", e.target.value)}>
                  {COUNTRIES.map(c => <option key={c.key} value={c.key}>{c.flag} {c.key}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                  Course / Program
                </label>
                <input style={INPUT} value={form.course} onChange={e => set("course", e.target.value)} placeholder="e.g. Nursing, IELTS, Japanese…" />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
                  Purpose of Visit
                </label>
                <select style={INPUT} value={form.purpose} onChange={e => set("purpose", e.target.value)}>
                  {PURPOSES.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>

            {/* Row 3: Handled By, Date, Time, Priority */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "12px", marginBottom: "14px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  Handled By
                </label>
                <select style={INPUT} value={form.handled_by} onChange={e => set("handled_by", e.target.value)}>
                  {COUNSELORS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  Date
                </label>
                <input type="date" style={INPUT} value={form.date} onChange={e => set("date", e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  Time
                </label>
                <input type="time" style={INPUT} value={form.time} onChange={e => set("time", e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  Priority
                </label>
                <select style={INPUT} value={form.priority} onChange={e => set("priority", e.target.value)}>
                  <option value="hot">🔴 Hot</option>
                  <option value="warm">🟠 Warm</option>
                  <option value="cold">🔵 Cold</option>
                </select>
              </div>
            </div>

            {/* Notes */}
            <div style={{ marginBottom: "18px" }}>
              <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                Initial Notes
              </label>
              <textarea
                style={{ ...INPUT, resize: "vertical", minHeight: "68px" }}
                value={form.notes} onChange={e => set("notes", e.target.value)}
                placeholder="What did the visitor say? Any specific requirements or context…"
              />
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button type="button" onClick={() => setShowAdd(false)} style={{ padding: "8px 16px", border: `1.5px solid ${C.border}`, borderRadius: "8px", background: "transparent", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "13px", color: C.muted }}>Cancel</button>
              <button type="submit" style={{ padding: "9px 22px", background: C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px", display: "flex", alignItems: "center", gap: "7px" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                Save Walk-in
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* ── Visitor list ── */}
      <div style={{ fontSize: "13px", color: C.muted, marginBottom: "10px" }}>
        {filtered.length} walk-in{filtered.length !== 1 ? "s" : ""} · {filtered.filter(v => v.converted).length} converted
      </div>

      {filtered.length === 0 ? (
        <Card style={{ textAlign: "center", padding: "48px 24px" }}>
          <div style={{ fontSize: "32px", marginBottom: "10px" }}>🚶</div>
          <div style={{ fontSize: "15px", fontWeight: "700", color: C.navy, marginBottom: "6px" }}>No walk-ins found</div>
          <div style={{ fontSize: "13px", color: C.muted }}>Try adjusting the filters or log a new walk-in.</div>
        </Card>
      ) : (
        <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, overflow: "hidden" }}>
          {filtered.map((v, i) => {
            const av = avatarStyle(v.name);
            const country = COUNTRIES.find(c => c.key === v.interest);
            const prio = PRIORITY_META[v.priority] || PRIORITY_META.warm;
            const isExpanded = expandedId === v.id;

            return (
              <div key={v.id} style={{ borderBottom: i < filtered.length - 1 ? `1px solid ${C.border}` : "none" }}>

                {/* Row */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : v.id)}
                  style={{ display: "flex", alignItems: "center", gap: "14px", padding: "14px 20px", cursor: "pointer", transition: "background 0.1s", background: isExpanded ? C.offWhite : "transparent" }}
                  onMouseEnter={e => { if (!isExpanded) e.currentTarget.style.background = "#fafaf8"; }}
                  onMouseLeave={e => { if (!isExpanded) e.currentTarget.style.background = "transparent"; }}
                >
                  {/* Avatar */}
                  <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: av.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: "700", color: av.fg, flexShrink: 0 }}>
                    {initials(v.name)}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy, display: "flex", alignItems: "center", gap: "8px" }}>
                      {v.name}
                      <span style={{ fontSize: "11px", fontWeight: "700", color: prio.color, background: prio.bg, padding: "2px 8px", borderRadius: "20px" }}>{prio.label}</span>
                    </div>
                    <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
                      <span>📞 {v.phone}</span>
                      {v.interest && <span>{country?.flag} {v.interest}</span>}
                      {v.course && <span>📚 {v.course}</span>}
                      <span>🎯 {v.purpose}</span>
                    </div>
                  </div>

                  {/* Right meta */}
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
                    <div style={{ textAlign: "right", fontSize: "12px", color: C.muted }}>
                      <div style={{ fontWeight: "600" }}>{v.handled_by}</div>
                      <div>{v.date} · {v.time}</div>
                    </div>
                    <span style={{ fontSize: "11px", fontWeight: "700", padding: "3px 10px", borderRadius: "20px", background: v.converted ? "#dcfce7" : "#fef3c7", color: v.converted ? "#16a34a" : "#d97706" }}>
                      {v.converted ? "Converted" : "Pending"}
                    </span>
                    {!v.converted && (
                      <button
                        onClick={e => { e.stopPropagation(); handleConvert(v.id); }}
                        style={{ padding: "6px 12px", background: "transparent", border: `1px solid ${C.border}`, borderRadius: "6px", cursor: "pointer", fontSize: "12px", color: C.navy, fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "600" }}
                      >
                        Convert →
                      </button>
                    )}
                    <span style={{ color: C.muted, fontSize: "12px" }}>{isExpanded ? "▲" : "▼"}</span>
                  </div>
                </div>

                {/* Expanded detail panel */}
                {isExpanded && (
                  <div style={{ background: C.offWhite, borderTop: `1px solid ${C.border}`, padding: "20px 24px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>

                      {/* Left: details + notes */}
                      <div>
                        <div style={{ fontSize: "12px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>Contact Details</div>
                        <div style={{ background: "#fff", borderRadius: "10px", border: `1px solid ${C.border}`, padding: "14px 16px", marginBottom: "14px" }}>
                          {[
                            ["Phone", v.phone],
                            ["Destination", (country?.flag || "") + " " + (v.interest || "—")],
                            ["Course", v.course || "—"],
                            ["Purpose", v.purpose],
                            ["Counselor", v.handled_by],
                            ["Priority", prio.label],
                          ].map(([label, val]) => (
                            <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${C.border}`, fontSize: "13px" }}>
                              <span style={{ color: C.muted }}>{label}</span>
                              <span style={{ fontWeight: "600", color: C.navy }}>{val}</span>
                            </div>
                          ))}
                        </div>

                        <div style={{ fontSize: "12px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "8px" }}>Notes</div>
                        <textarea
                          style={{ ...INPUT, resize: "vertical", minHeight: "72px", fontSize: "13px" }}
                          value={v.notes || ""}
                          onChange={e => handleUpdateNotes(v.id, e.target.value)}
                          placeholder="Add notes about this visitor…"
                        />
                      </div>

                      {/* Right: timeline */}
                      <div>
                        <div style={{ fontSize: "12px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>Activity Timeline</div>
                        <div style={{ background: "#fff", borderRadius: "10px", border: `1px solid ${C.border}`, padding: "14px 16px", marginBottom: "12px" }}>
                          {(v.timeline || []).map((t, idx) => (
                            <div key={idx} style={{ display: "flex", gap: "12px", marginBottom: idx < v.timeline.length - 1 ? "12px" : 0 }}>
                              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                                <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: t.done ? "#16a34a" : C.border, flexShrink: 0, marginTop: "2px" }} />
                                {idx < v.timeline.length - 1 && <div style={{ width: "2px", flex: 1, background: C.border }} />}
                              </div>
                              <div style={{ paddingBottom: idx < v.timeline.length - 1 ? "10px" : 0 }}>
                                <div style={{ fontSize: "13px", fontWeight: "600", color: t.done ? C.navy : C.muted }}>{t.text}</div>
                                <div style={{ fontSize: "11px", color: C.muted, marginTop: "2px" }}>{t.time}</div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Add note to timeline */}
                        <div style={{ display: "flex", gap: "8px" }}>
                          <input
                            style={{ ...INPUT, flex: 1 }}
                            value={newNote[v.id] || ""}
                            onChange={e => setNewNote(n => ({ ...n, [v.id]: e.target.value }))}
                            placeholder="Add timeline note…"
                            onKeyDown={e => e.key === "Enter" && handleAddNote(v.id)}
                          />
                          <button
                            onClick={() => handleAddNote(v.id)}
                            style={{ padding: "9px 14px", background: C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "12px", fontWeight: "600", whiteSpace: "nowrap" }}
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Action row */}
                    <div style={{ display: "flex", gap: "8px", marginTop: "18px", paddingTop: "16px", borderTop: `1px solid ${C.border}` }}>
                      {!v.converted ? (
                        <button
                          onClick={() => handleConvert(v.id)}
                          style={{ padding: "8px 18px", background: "#16a34a", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "13px", fontWeight: "700" }}
                        >
                          ✓ Convert to Applicant
                        </button>
                      ) : (
                        <span style={{ padding: "8px 14px", fontSize: "13px", color: "#16a34a", fontWeight: "700" }}>✓ Already converted</span>
                      )}
                      <button
                        onClick={() => handleScheduleFollowup(v.id)}
                        style={{ padding: "8px 16px", border: `1.5px solid ${C.border}`, borderRadius: "8px", background: "#fff", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "13px", color: C.navy, fontWeight: "600" }}
                      >
                        📅 Schedule Follow-up
                      </button>
                      <div style={{ flex: 1 }} />
                      <button
                        onClick={() => handleDelete(v.id)}
                        style={{ padding: "8px 14px", border: `1.5px solid #fecaca`, borderRadius: "8px", background: "#fff", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "13px", color: C.danger, fontWeight: "600" }}
                      >
                        🗑 Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── DOCUMENTS PAGE ───────────────────────────────────────────────────────────
export function DocumentsPage({ user }) {
  const [search, setSearch] = useState("");
  const students = [
    { name: "Sita Maharjan",  docs: { passport: true,  academic: true,  bank_statement: false, sop: true,  cv: true,  photos: false, medical: false } },
    { name: "Bikash Thapa",   docs: { passport: true,  academic: false, bank_statement: false, sop: false, cv: true,  photos: true,  medical: false } },
    { name: "Puja Shrestha",  docs: { passport: true,  academic: true,  bank_statement: true,  sop: true,  cv: true,  photos: true,  medical: true  } },
    { name: "Manisha Tamang", docs: { passport: false, academic: false, bank_statement: false, sop: false, cv: false, photos: false, medical: false } },
  ];
  const filtered = students.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()));
  const cols = ["passport", "academic", "bank_statement", "sop", "cv", "photos", "medical"];
  const labels = { passport: "Passport", academic: "Academics", bank_statement: "Bank Stmt", sop: "SOP", cv: "CV", photos: "Photos", medical: "Medical" };

  return (
    <div>
      <div style={{ marginBottom: "16px" }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search students…" style={{ ...INPUT, width: "220px" }} />
      </div>
      <Card>
        <div style={{ overflow: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: C.offWhite }}>
              <tr>
                <th style={{ padding: "12px 14px", textAlign: "left", fontSize: "12px", fontWeight: "700", color: C.muted, borderBottom: `1px solid ${C.border}` }}>Student</th>
                {cols.map(c => (
                  <th key={c} style={{ padding: "12px 8px", textAlign: "center", fontSize: "11px", fontWeight: "700", color: C.muted, borderBottom: `1px solid ${C.border}`, minWidth: "70px" }}>{labels[c]}</th>
                ))}
                <th style={{ padding: "12px 8px", textAlign: "center", fontSize: "11px", fontWeight: "700", color: C.muted, borderBottom: `1px solid ${C.border}` }}>Progress</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, i) => {
                const done = cols.filter(c => s.docs[c]).length;
                return (
                  <tr key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
                    <td style={{ padding: "12px 14px", fontSize: "13px", fontWeight: "600", color: C.navy }}>{s.name}</td>
                    {cols.map(c => (
                      <td key={c} style={{ padding: "12px 8px", textAlign: "center" }}>
                        <span style={{ fontSize: "16px" }}>{s.docs[c] ? "✅" : "❌"}</span>
                      </td>
                    ))}
                    <td style={{ padding: "12px 8px", textAlign: "center" }}>
                      <span style={{ fontSize: "12px", fontWeight: "700", color: done === cols.length ? "#16a34a" : done >= 4 ? "#f59e0b" : "#ef4444" }}>
                        {done}/{cols.length}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── ABROAD PAGE ──────────────────────────────────────────────────────────────
export function AbroadPage() {
  const abroad = [
    { name: "Anisha Karki",  country: "🇯🇵 Japan",    university: "Sojobashi Language School", departed: "2026-04-01", status: "Studying" },
    { name: "Sunita Rai",    country: "🇦🇺 Australia", university: "RMIT University",           departed: "2026-02-15", status: "Studying" },
    { name: "Deepak Sharma", country: "🇨🇦 Canada",    university: "University of Toronto",     departed: "2026-01-10", status: "Studying" },
  ];
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginBottom: "20px" }}>
        {[{ l: "Currently Abroad", v: abroad.length, c: "#16a34a" }, { l: "Countries", v: 3, c: C.navy }, { l: "This Year", v: 14, c: "#7c3aed" }].map((s, i) => (
          <Card key={i} style={{ textAlign: "center" }}>
            <div style={{ fontSize: "28px", fontWeight: "800", color: s.c }}>{s.v}</div>
            <div style={{ fontSize: "13px", color: C.muted, marginTop: "4px" }}>{s.l}</div>
          </Card>
        ))}
      </div>
      <Card>
        <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy, marginBottom: "16px" }}>Students Currently Abroad</div>
        {abroad.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "14px", padding: "14px 0", borderBottom: i < abroad.length - 1 ? `1px solid ${C.border}` : "none" }}>
            <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#16a34a22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px" }}>✈️</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy }}>{s.name}</div>
              <div style={{ fontSize: "12px", color: C.muted }}>{s.university} · Departed {s.departed}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "13px", fontWeight: "600", color: C.navy }}>{s.country}</div>
              <span style={{ fontSize: "11px", fontWeight: "600", color: "#16a34a", background: "#dcfce7", padding: "2px 8px", borderRadius: "20px" }}>{s.status}</span>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

// ─── CLASSES PAGE ─────────────────────────────────────────────────────────────
export function ClassesPage() {
  const classes = [
    { name: "IELTS Preparation",    students: 12, instructor: "Anita Karki",  schedule: "Mon/Wed/Fri 6PM", status: "active" },
    { name: "TOPIK Korean Level 1", students: 8,  instructor: "External",     schedule: "Tue/Thu 5PM",     status: "active" },
    { name: "JLPT N4 Japanese",     students: 6,  instructor: "External",     schedule: "Sat/Sun 9AM",     status: "active" },
    { name: "Visa Interview Prep",  students: 4,  instructor: "Suresh Bista", schedule: "On Request",      status: "active" },
  ];
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "16px" }}>
        {classes.map((c, i) => (
          <Card key={i}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
              <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy }}>{c.name}</div>
              <span style={{ fontSize: "11px", fontWeight: "600", color: "#16a34a", background: "#dcfce7", padding: "3px 8px", borderRadius: "20px" }}>Active</span>
            </div>
            <div style={{ fontSize: "13px", color: C.muted, lineHeight: "1.8" }}>
              <div>👨‍🏫 {c.instructor}</div>
              <div>📅 {c.schedule}</div>
              <div>👥 {c.students} students enrolled</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── SETTINGS PAGE ────────────────────────────────────────────────────────────
export function SettingsPage({ user }) {
  return (
    <div style={{ maxWidth: "680px" }}>
      <Card style={{ marginBottom: "16px" }}>
        <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy, marginBottom: "18px" }}>🔗 Supabase Configuration</div>
        {[["Project URL", "https://YOUR_PROJECT.supabase.co"], ["Anon Key", "eyJ..."]].map(([l, v]) => (
          <div key={l} style={{ marginBottom: "14px" }}>
            <label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "5px" }}>{l}</label>
            <input defaultValue={v} style={{ ...INPUT, fontFamily: "monospace", color: C.muted }} />
          </div>
        ))}
        <button style={{ padding: "9px 20px", background: C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px" }}>Save Config</button>
      </Card>

      <Card style={{ marginBottom: "16px" }}>
        <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy, marginBottom: "18px" }}>🏢 Company Details</div>
        {[["Company Name", "Global Pathway Pvt Ltd"], ["Email", "crm.gpnepal@gmail.com"], ["Phone", ""], ["Address", "Kathmandu, Nepal"]].map(([l, v]) => (
          <div key={l} style={{ marginBottom: "14px" }}>
            <label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "5px" }}>{l}</label>
            <input defaultValue={v} style={INPUT} />
          </div>
        ))}
        <button style={{ padding: "9px 20px", background: C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px" }}>Save Details</button>
      </Card>

      <Card>
        <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy, marginBottom: "12px" }}>📊 Database Schema</div>
        <div style={{ fontSize: "13px", color: C.muted, lineHeight: "1.9", fontFamily: "monospace", background: C.offWhite, borderRadius: "8px", padding: "14px" }}>
          <div style={{ color: C.navy, fontWeight: "700", marginBottom: "6px" }}>Required Supabase Tables:</div>
          {[
            "applicants (id, name, phone, email, country, course, stage, priority, source, assignee, visa_status, notes, created_at)",
            "staff (id, name, role, email, phone, joined, active)",
            "payments (id, student, type, amount, status, date, receipt)",
            "tasks (id, title, assignee, due, priority, status, student)",
            "appointments (id, student, type, counselor, date, time, status)",
            "visitors (id, name, phone, interest, course, purpose, date, time, handled_by, converted, priority, notes, timeline)",
            "students_auth (id, name, email, applicant_id) -- for student login",
          ].map((t, i) => <div key={i} style={{ marginBottom: "4px", fontSize: "12px" }}>• {t}</div>)}
        </div>
      </Card>
    </div>
  );
}