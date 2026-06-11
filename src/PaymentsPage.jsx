import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { C, PERMISSIONS } from "./constants";

// ─── helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) => `NPR ${Number(n || 0).toLocaleString()}`;
const fmtDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
};
const newReceipt = () => "RCP-" + Date.now().toString().slice(-6);

const STATUS = {
  paid:    { label: "PAID",    color: "#16a34a", bg: "#dcfce7", border: "#bbf7d0" },
  due:     { label: "DUE",     color: "#dc2626", bg: "#fef2f2", border: "#fecaca" },
  partial: { label: "PARTIAL", color: "#d97706", bg: "#fef3c7", border: "#fde68a" },
};

function normaliseStatus(s) {
  if (!s) return "due";
  if (s === "pending") return "due";
  return s;
}

const MODES = ["Cash", "eSewa", "Khalti", "Bank Transfer", "Cheque"];
const TYPES = ["Counseling Fee","Application Fee","Visa Processing Fee","Full Package Fee","Test Prep Fee","Other"];

const inp = {
  width: "100%", padding: "9px 12px",
  border: `1.5px solid ${C.border}`, borderRadius: "8px",
  fontSize: "13px", fontFamily: "'Plus Jakarta Sans', sans-serif",
  color: C.navy, outline: "none", boxSizing: "border-box", background: "#fff",
};

// ─── PRINT RECEIPT ─────────────────────────────────────────────────────────────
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
    <div class="row"><span class="lbl">Status</span><span class="status">${(p.status || "due").toUpperCase()}</span></div>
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

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function PaymentsPage({ user }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    student: "", type: "Counseling Fee", amount_due: "", amount: "",
    status: "due", date: new Date().toISOString().split("T")[0],
    method: "Cash", notes: "",
    applicant_id: null, // ← NEW: link to applicant
  });

  const canAdd = PERMISSIONS.canAddPayment(user?.role);

  // ── load from Supabase ──────────────────────────────────────────────────────
  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("payments")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setPayments(data || []);
    } catch (e) {
      console.error("Payments load error:", e.message);
    } finally {
      setLoading(false);
    }
  }

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })); }

  // ── derived stats ──────────────────────────────────────────────────────────
  const totalPaid  = payments.reduce((s, p) => s + Number(p.amount    || 0), 0);
  const totalDue   = payments.reduce((s, p) => s + Number(p.amount_due || 0), 0);
  const dueCount   = payments.filter(p => normaliseStatus(p.status) !== "paid").length;
  const paidCount  = payments.filter(p => normaliseStatus(p.status) === "paid").length;

  // ── filtered list ──────────────────────────────────────────────────────────
  const filtered = payments.filter(p => {
    const ns = normaliseStatus(p.status);
    const matchStatus = !statusFilter || ns === statusFilter;
    const q = search.toLowerCase();
    const matchSearch = !q
      || (p.student || "").toLowerCase().includes(q)
      || (p.notes || "").toLowerCase().includes(q)
      || (p.receipt_no || "").toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  // ── save ───────────────────────────────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const record = {
        student: form.student,
        type: form.type,
        amount_due: Number(form.amount_due) || 0,
        amount: Number(form.amount) || 0,
        status: form.status,
        date: form.date,
        method: form.method,
        notes: form.notes,
      };

      // ── AUTO-LINK applicant_id by matching student name ──────────────────
      if (form.student && !form.applicant_id) {
        try {
          const { data: applicantMatch } = await supabase
            .from("applicants")
            .select("id")
            .ilike("name", form.student.trim())
            .limit(1)
            .single();
          if (applicantMatch?.id) {
            record.applicant_id = applicantMatch.id;
          }
        } catch (_) {
          // No match found — that's fine, save without applicant_id
        }
      } else if (form.applicant_id) {
        record.applicant_id = form.applicant_id;
      }
      // ─────────────────────────────────────────────────────────────────────

      if (editId !== null) {
        const { data, error } = await supabase
          .from("payments").update(record).eq("id", editId).select().single();
        if (error) throw error;
        setPayments(arr => arr.map(p => p.id === editId ? data : p));
        setEditId(null);
      } else {
        record.receipt_no = newReceipt();
        const { data, error } = await supabase
          .from("payments").insert([record]).select().single();
        if (error) throw error;
        setPayments(arr => [data, ...arr]);
      }
      setShowAdd(false);
      resetForm();
    } catch (e) {
      alert("Save failed: " + e.message);
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setForm({
      student: "", type: "Counseling Fee", amount_due: "", amount: "",
      status: "due", date: new Date().toISOString().split("T")[0],
      method: "Cash", notes: "", applicant_id: null,
    });
  }

  function startEdit(p) {
    setForm({
      student: p.student || "",
      type: p.type || "Counseling Fee",
      amount_due: p.amount_due || "",
      amount: p.amount || "",
      status: normaliseStatus(p.status),
      date: p.date || "",
      method: p.method || "Cash",
      notes: p.notes || "",
      applicant_id: p.applicant_id || null, // ← preserve existing link
    });
    setEditId(p.id);
    setShowAdd(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    if (!confirm("Delete this invoice?")) return;
    const { error } = await supabase.from("payments").delete().eq("id", id);
    if (error) { alert("Delete failed: " + error.message); return; }
    setPayments(arr => arr.filter(p => p.id !== id));
  }

  // ── styles ─────────────────────────────────────────────────────────────────
  const card = { background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, padding: "20px 24px" };
  const thStyle = { padding: "11px 14px", textAlign: "left", fontSize: "11px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", borderBottom: `1.5px solid ${C.border}`, whiteSpace: "nowrap" };
  const tdStyle = (bold) => ({ padding: "12px 14px", fontSize: "13px", fontWeight: bold ? "700" : "400", color: bold ? C.navy : C.muted, verticalAlign: "middle" });

  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "14px", marginBottom: "22px" }}>
        {[
          { label: "Total Paid",   value: fmt(totalPaid),  color: "#16a34a", icon: "✅" },
          { label: "Total Due",    value: fmt(totalDue),   color: "#dc2626", icon: "⏳" },
          { label: "Paid Records", value: paidCount,       color: C.navy,    icon: "📋" },
          { label: "Outstanding",  value: dueCount,        color: "#d97706", icon: "🔔" },
        ].map((s, i) => (
          <div key={i} style={{ ...card, padding: "18px 20px" }}>
            <div style={{ fontSize: "11px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: "6px" }}>{s.icon} {s.label}</div>
            <div style={{ fontSize: "22px", fontWeight: "800", color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px", flexWrap: "wrap", gap: "10px" }}>
        <h2 style={{ fontSize: "22px", fontWeight: "800", color: C.navy, margin: 0 }}>
          Invoices
          <span style={{ fontSize: "14px", fontWeight: "600", color: C.muted, marginLeft: "8px" }}>
            ({filtered.length}/{payments.length})
          </span>
        </h2>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span style={{ fontSize: "13px", color: C.muted, fontWeight: "600" }}>Total Paid:</span>
          <span style={{ fontSize: "18px", fontWeight: "800", color: C.navy }}>{fmt(totalPaid)}</span>
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "14px", alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "0 0 220px" }}>
          <span style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", fontSize: "13px", color: C.muted }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, receipt…" style={{ ...inp, paddingLeft: "30px" }} />
        </div>
        <div style={{ display: "flex", gap: "6px" }}>
          {[
            { key: "",        label: "All",      color: C.navy    },
            { key: "paid",    label: "✅ Paid",   color: "#16a34a" },
            { key: "due",     label: "🔴 Due",    color: "#dc2626" },
            { key: "partial", label: "🟡 Partial",color: "#d97706" },
          ].map(f => (
            <button key={f.key} onClick={() => setStatusFilter(f.key)} style={{ padding: "7px 14px", border: `1.5px solid ${statusFilter === f.key ? f.color : C.border}`, borderRadius: "8px", background: statusFilter === f.key ? f.color + "15" : "#fff", color: statusFilter === f.key ? f.color : C.muted, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}>
              {f.label}
            </button>
          ))}
        </div>
        <button onClick={() => load()} style={{ padding: "7px 12px", border: `1.5px solid ${C.border}`, borderRadius: "8px", background: "#fff", cursor: "pointer", fontSize: "13px", color: C.muted, fontFamily: "'Plus Jakarta Sans', sans-serif" }} title="Refresh">↻</button>
        {canAdd && (
          <button onClick={() => { resetForm(); setEditId(null); setShowAdd(v => !v); }} style={{ marginLeft: "auto", padding: "9px 18px", background: C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px" }}>
            + Add Invoice
          </button>
        )}
      </div>

      {/* Add / Edit form */}
      {showAdd && (
        <div style={{ ...card, marginBottom: "16px" }}>
          <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy, marginBottom: "16px" }}>
            {editId !== null ? "✏️ Edit Invoice" : "➕ New Invoice"}
          </div>
          <form onSubmit={handleSubmit}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: "12px", marginBottom: "12px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "block", marginBottom: "4px", textTransform: "uppercase" }}>Student / Client *</label>
                <input required style={inp} value={form.student} onChange={e => setF("student", e.target.value)} placeholder="Full name" />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "block", marginBottom: "4px", textTransform: "uppercase" }}>Type</label>
                <select style={inp} value={form.type} onChange={e => setF("type", e.target.value)}>
                  {TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "block", marginBottom: "4px", textTransform: "uppercase" }}>Amt Due (NPR)</label>
                <input type="number" min="0" style={inp} value={form.amount_due} onChange={e => setF("amount_due", e.target.value)} placeholder="0" />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "block", marginBottom: "4px", textTransform: "uppercase" }}>Amt Paid (NPR) *</label>
                <input required type="number" min="0" style={inp} value={form.amount} onChange={e => setF("amount", e.target.value)} placeholder="0" />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 2fr", gap: "12px", marginBottom: "16px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "block", marginBottom: "4px", textTransform: "uppercase" }}>Status</label>
                <select style={inp} value={form.status} onChange={e => setF("status", e.target.value)}>
                  <option value="paid">✅ Paid</option>
                  <option value="due">🔴 Due</option>
                  <option value="partial">🟡 Partial</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "block", marginBottom: "4px", textTransform: "uppercase" }}>Paid Date</label>
                <input type="date" style={inp} value={form.date} onChange={e => setF("date", e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "block", marginBottom: "4px", textTransform: "uppercase" }}>Mode</label>
                <select style={inp} value={form.method} onChange={e => setF("method", e.target.value)}>
                  {MODES.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "700", color: C.muted, display: "block", marginBottom: "4px", textTransform: "uppercase" }}>Remarks</label>
                <input style={inp} value={form.notes} onChange={e => setF("notes", e.target.value)} placeholder="Optional note" />
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button type="button" onClick={() => { setShowAdd(false); setEditId(null); }} style={{ padding: "9px 18px", border: `1.5px solid ${C.border}`, borderRadius: "8px", background: "transparent", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "13px" }}>Cancel</button>
              <button type="submit" disabled={saving} style={{ padding: "9px 20px", background: saving ? C.muted : C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: saving ? "not-allowed" : "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px" }}>
                {saving ? "Saving…" : editId !== null ? "Save Changes" : "Save Invoice"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div style={{ ...card, padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "64px", color: C.muted, fontSize: "14px" }}>Loading invoices…</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "760px" }}>
              <thead style={{ background: C.offWhite }}>
                <tr>
                  <th style={{ ...thStyle, width: "28px" }}></th>
                  <th style={thStyle}>Name</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Amt Due</th>
                  <th style={thStyle}>Amt Paid</th>
                  <th style={thStyle}>Paid Date</th>
                  <th style={thStyle}>Mode</th>
                  <th style={thStyle}>Remarks</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "64px", color: C.muted }}>
                      <div style={{ fontSize: "36px", marginBottom: "10px", opacity: 0.25 }}>💰</div>
                      <div style={{ fontWeight: "700", fontSize: "15px", color: C.navy, marginBottom: "4px" }}>No invoices yet</div>
                      <div style={{ fontSize: "13px" }}>Click "+ Add Invoice" to record the first payment.</div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const ns = normaliseStatus(p.status);
                    const st = STATUS[ns] || STATUS.due;
                    return (
                      <tr key={p.id}
                        style={{ borderBottom: `1px solid ${C.border}` }}
                        onMouseEnter={e => e.currentTarget.style.background = "#fafbfd"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                      >
                        <td style={{ padding: "12px 6px 12px 16px", verticalAlign: "middle" }}>
                          <input type="checkbox" style={{ accentColor: C.navy, width: "14px", height: "14px" }} />
                        </td>
                        <td style={tdStyle(true)}>
                          <div style={{ fontWeight: "700", color: C.navy }}>{p.student || "—"}</div>
                          {p.type && <div style={{ fontSize: "11px", color: C.muted, marginTop: "1px" }}>{p.type}</div>}
                          {p.applicant_id && (
                            <div style={{ fontSize: "10px", color: "#16a34a", marginTop: "1px" }}>✓ Linked</div>
                          )}
                        </td>
                        <td style={tdStyle(false)}>
                          <span style={{ display: "inline-block", fontSize: "11px", fontWeight: "700", padding: "3px 10px", borderRadius: "6px", color: st.color, background: st.bg, border: `1px solid ${st.border}`, letterSpacing: "0.3px" }}>
                            {st.label}
                          </span>
                        </td>
                        <td style={{ ...tdStyle(false), color: Number(p.amount_due) > 0 ? "#dc2626" : C.muted }}>
                          NPR {Number(p.amount_due || 0).toLocaleString()}
                        </td>
                        <td style={{ ...tdStyle(true), color: "#16a34a" }}>
                          NPR {Number(p.amount || 0).toLocaleString()}
                        </td>
                        <td style={tdStyle(false)}>{fmtDate(p.date)}</td>
                        <td style={tdStyle(false)}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <span style={{ fontSize: "12px" }}>💳</span>
                            {p.method || "Cash"}
                          </span>
                        </td>
                        <td style={{ ...tdStyle(false), maxWidth: "140px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {p.notes || <span style={{ color: "#cbd5e1" }}>—</span>}
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "right", verticalAlign: "middle" }}>
                          <div style={{ display: "flex", gap: "5px", justifyContent: "flex-end" }}>
                            <button onClick={() => printReceipt(p)} title="Print receipt" style={{ padding: "5px 10px", border: `1.5px solid ${C.border}`, borderRadius: "6px", background: "#fff", cursor: "pointer", fontSize: "12px", color: C.muted, fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "600" }}>🖨️</button>
                            {canAdd && <>
                              <button onClick={() => startEdit(p)} title="Edit" style={{ padding: "5px 10px", border: `1.5px solid ${C.border}`, borderRadius: "6px", background: "#fff", cursor: "pointer", fontSize: "12px", color: C.muted, fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "600" }}>✏️</button>
                              <button onClick={() => handleDelete(p.id)} title="Delete" style={{ padding: "5px 10px", border: "1.5px solid #fecaca", borderRadius: "6px", background: "#fef2f2", cursor: "pointer", fontSize: "12px", color: "#dc2626", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "600" }}>🗑️</button>
                            </>}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div style={{ padding: "12px 20px", borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: C.offWhite }}>
            <span style={{ fontSize: "12px", color: C.muted }}>Showing {filtered.length} of {payments.length} invoices</span>
            <span style={{ fontSize: "13px", fontWeight: "700", color: C.navy }}>
              Paid: <span style={{ color: "#16a34a" }}>{fmt(filtered.reduce((s, p) => s + Number(p.amount || 0), 0))}</span>
              &nbsp;·&nbsp;
              Due: <span style={{ color: "#dc2626" }}>{fmt(filtered.reduce((s, p) => s + Number(p.amount_due || 0), 0))}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}