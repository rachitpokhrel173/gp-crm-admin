import { useState } from "react";
import { C } from "./constants";

// ─── TASKS ────────────────────────────────────────────────────────────────────
const MOCK_TASKS = [
  { id: 1, title: "Submit Sita's bank docs to embassy",     assignee: "Suresh Bista",  due: "2026-06-09", priority: "high",   status: "pending",  student: "Sita Maharjan" },
  { id: 2, title: "Send SOP feedback to Bikash",            assignee: "Anita Karki",   due: "2026-06-09", priority: "high",   status: "pending",  student: "Bikash Thapa" },
  { id: 3, title: "Prepare Puja's visa appointment pack",   assignee: "Suresh Bista",  due: "2026-06-12", priority: "medium", status: "pending",  student: "Puja Shrestha" },
  { id: 4, title: "Follow up: Niraj's visa decision",       assignee: "Anita Karki",   due: "2026-06-13", priority: "medium", status: "pending",  student: "Niraj Gurung" },
  { id: 5, title: "IELTS prep materials for Rajan",         assignee: "Anita Karki",   due: "2026-06-15", priority: "low",    status: "pending",  student: "Rajan Bhandari" },
  { id: 6, title: "Counseling session: Manisha Tamang",     assignee: "Anita Karki",   due: "2026-06-10", priority: "high",   status: "done",     student: "Manisha Tamang" },
  { id: 7, title: "Document checklist review: Dipesh Rai",  assignee: "Suresh Bista",  due: "2026-06-08", priority: "medium", status: "done",     student: "Dipesh Rai" },
];

const PRIORITY_COLOR = { high: { color: "#ef4444", bg: "#fef2f2" }, medium: { color: "#f59e0b", bg: "#fef3c7" }, low: { color: "#64748b", bg: "#f1f5f9" } };

export function TasksPage({ user }) {
  const [tasks, setTasks] = useState(MOCK_TASKS);
  const [filter, setFilter] = useState("pending");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: "", assignee: "", due: "", priority: "medium", student: "" });

  function toggle(id) {
    setTasks(arr => arr.map(t => t.id === id ? { ...t, status: t.status === "done" ? "pending" : "done" } : t));
  }

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  function handleAdd(e) {
    e.preventDefault();
    setTasks(arr => [...arr, { ...form, id: Date.now(), status: "pending" }]);
    setShowAdd(false);
    setForm({ title: "", assignee: "", due: "", priority: "medium", student: "" });
  }

  const filtered = tasks.filter(t => filter === "all" ? true : t.status === filter);
  const pending = tasks.filter(t => t.status === "pending").length;

  const inputStyle = { width: "100%", padding: "9px 12px", border: `1.5px solid ${C.border}`, borderRadius: "8px", fontSize: "13px", fontFamily: "'Plus Jakarta Sans', sans-serif", color: C.navy, outline: "none", boxSizing: "border-box", background: "#fff" };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div style={{ display: "flex", gap: "6px" }}>
          {["pending", "done", "all"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding: "8px 16px", border: `1.5px solid ${filter === f ? C.navy : C.border}`, borderRadius: "8px", background: filter === f ? C.navy : "#fff", color: filter === f ? "#fff" : C.muted, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>
              {f.charAt(0).toUpperCase() + f.slice(1)}{f === "pending" ? ` (${pending})` : ""}
            </button>
          ))}
        </div>
        <button onClick={() => setShowAdd(v => !v)} style={{ padding: "9px 18px", background: C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px" }}>+ Add Task</button>
      </div>

      {showAdd && (
        <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, padding: "20px", marginBottom: "16px" }}>
          <form onSubmit={handleAdd}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: "12px", marginBottom: "12px" }}>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "4px" }}>Task Title</label><input required style={inputStyle} value={form.title} onChange={e => set("title", e.target.value)} /></div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "4px" }}>Assigned To</label><input style={inputStyle} value={form.assignee} onChange={e => set("assignee", e.target.value)} /></div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "4px" }}>Due Date</label><input type="date" style={inputStyle} value={form.due} onChange={e => set("due", e.target.value)} /></div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "4px" }}>Priority</label>
                <select style={inputStyle} value={form.priority} onChange={e => set("priority", e.target.value)}>
                  <option value="high">🔴 High</option>
                  <option value="medium">🟡 Medium</option>
                  <option value="low">🟢 Low</option>
                </select>
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button type="button" onClick={() => setShowAdd(false)} style={{ padding: "8px 16px", border: `1.5px solid ${C.border}`, borderRadius: "8px", background: "transparent", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "13px" }}>Cancel</button>
              <button type="submit" style={{ padding: "8px 18px", background: C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px" }}>Add Task</button>
            </div>
          </form>
        </div>
      )}

      <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, overflow: "hidden" }}>
        {filtered.map((t, i) => {
          const prio = PRIORITY_COLOR[t.priority] || PRIORITY_COLOR.medium;
          return (
            <div key={t.id} style={{ display: "flex", alignItems: "center", gap: "14px", padding: "14px 18px", borderBottom: i < filtered.length - 1 ? `1px solid ${C.border}` : "none", opacity: t.status === "done" ? 0.6 : 1 }}>
              <input type="checkbox" checked={t.status === "done"} onChange={() => toggle(t.id)} style={{ width: "16px", height: "16px", accentColor: C.navy, flexShrink: 0, cursor: "pointer" }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "14px", fontWeight: "600", color: C.navy, textDecoration: t.status === "done" ? "line-through" : "none" }}>{t.title}</div>
                <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px" }}>
                  {t.student && <span>👤 {t.student} · </span>}
                  <span>Assigned: {t.assignee || "—"}</span>
                </div>
              </div>
              <span style={{ fontSize: "11px", fontWeight: "700", color: prio.color, background: prio.bg, padding: "3px 10px", borderRadius: "20px" }}>{t.priority}</span>
              <span style={{ fontSize: "12px", color: t.due === "2026-06-09" ? C.danger : C.muted, fontWeight: t.due === "2026-06-09" ? "700" : "400" }}>{t.due || "—"}</span>
            </div>
          );
        })}
        {filtered.length === 0 && <div style={{ textAlign: "center", padding: "48px", color: C.muted }}>No tasks found</div>}
      </div>
    </div>
  );
}

// ─── APPOINTMENTS ─────────────────────────────────────────────────────────────
const MOCK_APPOINTMENTS = [
  { id: 1, student: "Sita Maharjan",  type: "Document Review",  counselor: "Suresh Bista", date: "2026-06-10", time: "10:00 AM", status: "upcoming", country: "🇨🇦" },
  { id: 2, student: "Bikash Thapa",   type: "Counseling",       counselor: "Anita Karki",  date: "2026-06-10", time: "11:30 AM", status: "upcoming", country: "🇦🇺" },
  { id: 3, student: "Puja Shrestha",  type: "Visa Briefing",    counselor: "Anita Karki",  date: "2026-06-11", time: "2:00 PM",  status: "upcoming", country: "🇬🇧" },
  { id: 4, student: "Niraj Gurung",   type: "Follow-up",        counselor: "Anita Karki",  date: "2026-06-12", time: "3:30 PM",  status: "upcoming", country: "🇺🇸" },
  { id: 5, student: "Rajan Bhandari", type: "Initial Inquiry",  counselor: "Anita Karki",  date: "2026-06-08", time: "9:00 AM",  status: "completed", country: "🇰🇷" },
];

export function AppointmentsPage({ user }) {
  const [apts, setApts] = useState(MOCK_APPOINTMENTS);
  const [filter, setFilter] = useState("upcoming");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ student: "", type: "Counseling", counselor: "", date: "", time: "" });

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  const filtered = apts.filter(a => filter === "all" ? true : a.status === filter);
  const today = apts.filter(a => a.date === "2026-06-09");

  const inputStyle = { width: "100%", padding: "9px 12px", border: `1.5px solid ${C.border}`, borderRadius: "8px", fontSize: "13px", fontFamily: "'Plus Jakarta Sans', sans-serif", color: C.navy, outline: "none", boxSizing: "border-box", background: "#fff" };

  return (
    <div>
      {/* Today's appointments */}
      {today.length > 0 && (
        <div style={{ background: `linear-gradient(135deg, ${C.navy}, ${C.navyLight})`, borderRadius: "14px", padding: "18px 22px", marginBottom: "20px", color: "#fff" }}>
          <div style={{ fontSize: "13px", fontWeight: "600", color: C.gold, marginBottom: "10px" }}>TODAY'S APPOINTMENTS</div>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {today.map(a => (
              <div key={a.id} style={{ background: "rgba(255,255,255,0.1)", borderRadius: "10px", padding: "12px 16px" }}>
                <div style={{ fontSize: "14px", fontWeight: "700" }}>{a.student}</div>
                <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.7)", marginTop: "3px" }}>{a.type} · {a.time}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <div style={{ display: "flex", gap: "6px" }}>
          {["upcoming", "completed", "all"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding: "8px 16px", border: `1.5px solid ${filter === f ? C.navy : C.border}`, borderRadius: "8px", background: filter === f ? C.navy : "#fff", color: filter === f ? "#fff" : C.muted, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <button onClick={() => setShowAdd(v => !v)} style={{ padding: "9px 18px", background: C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px" }}>+ Schedule</button>
      </div>

      {showAdd && (
        <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, padding: "20px", marginBottom: "16px" }}>
          <form onSubmit={e => { e.preventDefault(); setApts(arr => [...arr, { ...form, id: Date.now(), status: "upcoming", country: "🌍" }]); setShowAdd(false); }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "12px" }}>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "4px" }}>Student Name</label><input required style={inputStyle} value={form.student} onChange={e => set("student", e.target.value)} /></div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "4px" }}>Type</label>
                <select style={inputStyle} value={form.type} onChange={e => set("type", e.target.value)}>
                  {["Initial Inquiry","Counseling","Document Review","Visa Briefing","Follow-up","Other"].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "4px" }}>Counselor / Officer</label><input style={inputStyle} value={form.counselor} onChange={e => set("counselor", e.target.value)} /></div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "4px" }}>Date</label><input type="date" required style={inputStyle} value={form.date} onChange={e => set("date", e.target.value)} /></div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "4px" }}>Time</label><input type="time" style={inputStyle} value={form.time} onChange={e => set("time", e.target.value)} /></div>
            </div>
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button type="button" onClick={() => setShowAdd(false)} style={{ padding: "8px 16px", border: `1.5px solid ${C.border}`, borderRadius: "8px", background: "transparent", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "13px" }}>Cancel</button>
              <button type="submit" style={{ padding: "8px 18px", background: C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px" }}>Schedule</button>
            </div>
          </form>
        </div>
      )}

      <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, overflow: "hidden" }}>
        {filtered.map((a, i) => (
          <div key={a.id} style={{ display: "flex", alignItems: "center", gap: "16px", padding: "14px 20px", borderBottom: i < filtered.length - 1 ? `1px solid ${C.border}` : "none" }}>
            <div style={{ width: "46px", height: "46px", background: a.status === "completed" ? C.border : C.navy, borderRadius: "10px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <div style={{ fontSize: "9px", color: a.status === "completed" ? C.muted : C.gold, fontWeight: "700" }}>{a.date.split("-")[1] === "06" ? "JUN" : "JUL"}</div>
              <div style={{ fontSize: "18px", fontWeight: "800", color: a.status === "completed" ? C.muted : "#fff", lineHeight: 1 }}>{a.date.split("-")[2]}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "14px", fontWeight: "700", color: C.navy }}>{a.student} {a.country}</div>
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px" }}>{a.type} · {a.counselor} · {a.time}</div>
            </div>
            <span style={{ fontSize: "11px", fontWeight: "600", color: a.status === "upcoming" ? "#16a34a" : C.muted, background: a.status === "upcoming" ? "#dcfce7" : C.offWhite, padding: "3px 10px", borderRadius: "20px" }}>
              {a.status === "upcoming" ? "Upcoming" : "Completed"}
            </span>
          </div>
        ))}
        {filtered.length === 0 && <div style={{ textAlign: "center", padding: "48px", color: C.muted }}>No appointments found</div>}
      </div>
    </div>
  );
}
