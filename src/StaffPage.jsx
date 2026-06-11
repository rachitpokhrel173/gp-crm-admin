import { useState } from "react";
import { C, ROLES, PERMISSIONS } from "./constants";

const MOCK_STAFF = [
  { id: 1, name: "Sanjay Adhikari",  role: "ceo",           email: "ceo@gpnepal.com",        phone: "9841100001", joined: "2023-01-01", active: true },
  { id: 2, name: "Priya Sharma",     role: "md",            email: "md@gpnepal.com",         phone: "9841100002", joined: "2023-01-15", active: true },
  { id: 3, name: "Rajan Thapa",      role: "manager",       email: "manager@gpnepal.com",    phone: "9841100003", joined: "2023-03-10", active: true },
  { id: 4, name: "Anita Karki",      role: "counselor",     email: "counselor@gpnepal.com",  phone: "9841100004", joined: "2023-05-01", active: true },
  { id: 5, name: "Suresh Bista",     role: "documentation", email: "docs@gpnepal.com",       phone: "9841100005", joined: "2023-07-20", active: true },
  { id: 6, name: "Nisha Tamang",     role: "admin",         email: "admin@gpnepal.com",      phone: "9841100006", joined: "2024-01-10", active: true },
  { id: 7, name: "Binod Rai",        role: "front_desk",    email: "reception@gpnepal.com",  phone: "9841100007", joined: "2024-03-05", active: true },
  { id: 8, name: "Kamala Poudel",    role: "general_staff", email: "staff@gpnepal.com",      phone: "9841100008", joined: "2024-06-01", active: true },
];

const inputStyle = { width: "100%", padding: "10px 12px", border: `1.5px solid ${C.border}`, borderRadius: "8px", fontSize: "13px", fontFamily: "'Plus Jakarta Sans', sans-serif", color: C.navy, outline: "none", boxSizing: "border-box", background: "#fff" };

function RolePermSummary({ role }) {
  const pages = PERMISSIONS.pages[role] || [];
  return (
    <div style={{ marginTop: "8px" }}>
      <div style={{ fontSize: "11px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: "6px" }}>Access Permissions</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
        {pages.map(p => (
          <span key={p} style={{ fontSize: "11px", padding: "2px 8px", background: C.navy + "15", color: C.navy, borderRadius: "20px", fontWeight: "600" }}>{p}</span>
        ))}
      </div>
    </div>
  );
}

export default function StaffPage({ user }) {
  const [staff, setStaff] = useState(MOCK_STAFF);
  const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ name: "", role: "general_staff", email: "", phone: "", joined: new Date().toISOString().split("T")[0] });
  const canManage = PERMISSIONS.canManageStaff(user?.role);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  function handleSave(e) {
    e.preventDefault();
    setStaff(arr => [...arr, { ...form, id: Date.now(), active: true }]);
    setShowAdd(false);
    setForm({ name: "", role: "general_staff", email: "", phone: "", joined: new Date().toISOString().split("T")[0] });
  }

  const roleGroups = [
    { label: "Leadership", roles: ["ceo", "md"] },
    { label: "Management", roles: ["manager", "admin"] },
    { label: "Operations", roles: ["counselor", "documentation"] },
    { label: "Front Office", roles: ["front_desk", "general_staff"] },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <div style={{ fontSize: "13px", color: C.muted }}>{staff.length} staff members · {staff.filter(s => s.active).length} active</div>
        </div>
        {canManage && (
          <button onClick={() => setShowAdd(v => !v)} style={{ padding: "10px 20px", background: C.navy, color: "#fff", border: "none", borderRadius: "9px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px" }}>
            + Add Staff Member
          </button>
        )}
      </div>

      {/* Add form */}
      {showAdd && (
        <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, padding: "24px", marginBottom: "20px" }}>
          <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy, marginBottom: "18px" }}>New Staff Member</div>
          <form onSubmit={handleSave}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px", marginBottom: "14px" }}>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "5px" }}>Full Name *</label><input required style={inputStyle} value={form.name} onChange={e => set("name", e.target.value)} /></div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "5px" }}>Role *</label>
                <select style={inputStyle} value={form.role} onChange={e => set("role", e.target.value)}>
                  {Object.entries(ROLES).filter(([k]) => k !== "student").map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "5px" }}>Email *</label><input required type="email" style={inputStyle} value={form.email} onChange={e => set("email", e.target.value)} /></div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "5px" }}>Phone</label><input style={inputStyle} value={form.phone} onChange={e => set("phone", e.target.value)} /></div>
              <div><label style={{ fontSize: "12px", fontWeight: "700", color: C.navy, display: "block", marginBottom: "5px" }}>Join Date</label><input type="date" style={inputStyle} value={form.joined} onChange={e => set("joined", e.target.value)} /></div>
            </div>
            <RolePermSummary role={form.role} />
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "16px" }}>
              <button type="button" onClick={() => setShowAdd(false)} style={{ padding: "9px 18px", border: `1.5px solid ${C.border}`, borderRadius: "8px", background: "transparent", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: "13px" }}>Cancel</button>
              <button type="submit" style={{ padding: "9px 20px", background: C.navy, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: "700", fontSize: "13px" }}>Save Staff Member</button>
            </div>
          </form>
        </div>
      )}

      {/* Staff by role group */}
      {roleGroups.map(group => {
        const groupStaff = staff.filter(s => group.roles.includes(s.role));
        if (groupStaff.length === 0) return null;
        return (
          <div key={group.label} style={{ marginBottom: "24px" }}>
            <div style={{ fontSize: "13px", fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "12px" }}>{group.label}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "14px" }}>
              {groupStaff.map(s => {
                const roleInfo = ROLES[s.role];
                const isCurrentUser = s.email === user?.email;
                return (
                  <div key={s.id} onClick={() => setSelected(selected?.id === s.id ? null : s)} style={{ background: "#fff", borderRadius: "12px", border: `2px solid ${isCurrentUser ? C.gold : C.border}`, padding: "18px", cursor: "pointer", transition: "all 0.15s" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
                      <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: roleInfo?.color || C.navy, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", fontWeight: "700", color: "#fff", flexShrink: 0 }}>
                        {s.name.split(" ").map(w => w[0]).join("").slice(0,2)}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: "15px", fontWeight: "700", color: C.navy }}>
                          {s.name} {isCurrentUser && <span style={{ fontSize: "11px", color: C.gold, fontWeight: "600" }}>(You)</span>}
                        </div>
                        <div style={{ fontSize: "11px", fontWeight: "600", color: roleInfo?.color, background: roleInfo?.bg, display: "inline-block", padding: "2px 8px", borderRadius: "20px", marginTop: "3px" }}>
                          {roleInfo?.label}
                        </div>
                      </div>
                      <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: s.active ? C.success : C.muted, flexShrink: 0 }} />
                    </div>
                    <div style={{ fontSize: "12px", color: C.muted, lineHeight: "1.8" }}>
                      <div>📧 {s.email}</div>
                      {s.phone && <div>📞 {s.phone}</div>}
                      <div>📅 Joined {s.joined}</div>
                    </div>
                    {selected?.id === s.id && (
                      <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: `1px solid ${C.border}` }}>
                        <RolePermSummary role={s.role} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Role legend */}
      <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, padding: "22px", marginTop: "8px" }}>
        <div style={{ fontSize: "15px", fontWeight: "700", color: C.navy, marginBottom: "16px" }}>Role Access Hierarchy</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "10px" }}>
          {Object.entries(ROLES).filter(([k]) => k !== "student").sort((a, b) => b[1].level - a[1].level).map(([k, v]) => (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px", background: v.bg, borderRadius: "8px" }}>
              <div style={{ fontSize: "18px", fontWeight: "800", color: v.color, minWidth: "24px", textAlign: "center" }}>{v.level}</div>
              <div>
                <div style={{ fontSize: "13px", fontWeight: "700", color: C.navy }}>{v.label}</div>
                <div style={{ fontSize: "11px", color: C.muted }}>Level {v.level} access</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
