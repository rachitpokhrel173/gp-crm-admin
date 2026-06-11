import { C, STAGES, COUNTRIES } from "./constants";

const STAGE_DATA = { lead: 42, inquiring: 61, counseling: 38, documentation: 29, applied: 24, visa: 19, class: 21, abroad: 14 };
const COUNTRY_DATA = { Australia: 54, Canada: 48, UK: 39, USA: 31, Japan: 28, Korea: 24, Finland: 14, Others: 10 };
const MONTHLY = [
  { month: "Jan", inquiries: 18, enrolled: 8,  abroad: 3 },
  { month: "Feb", inquiries: 22, enrolled: 10, abroad: 4 },
  { month: "Mar", inquiries: 31, enrolled: 14, abroad: 6 },
  { month: "Apr", inquiries: 28, enrolled: 12, abroad: 5 },
  { month: "May", inquiries: 35, enrolled: 16, abroad: 7 },
  { month: "Jun", inquiries: 41, enrolled: 18, abroad: 8 },
];

function StatCard({ label, value, sub, color }) {
  return (
    <div style={{ background: "#fff", borderRadius: "12px", border: `1px solid ${C.border}`, padding: "18px 20px" }}>
      <div style={{ fontSize: "26px", fontWeight: "800", color: color || C.navy }}>{value}</div>
      <div style={{ fontSize: "13px", fontWeight: "600", color: C.navy, marginTop: "4px" }}>{label}</div>
      {sub && <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px" }}>{sub}</div>}
    </div>
  );
}

function BarChart({ data, maxVal, color, label }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: "8px", height: "120px", padding: "0 4px" }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
          <div style={{ fontSize: "10px", fontWeight: "700", color: C.navy }}>{d.value}</div>
          <div style={{ width: "100%", background: color || C.navy, borderRadius: "4px 4px 0 0", height: `${Math.round((d.value / maxVal) * 80)}px`, minHeight: "4px", transition: "height 0.3s" }} />
          <div style={{ fontSize: "10px", color: C.muted, whiteSpace: "nowrap" }}>{d.label}</div>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage({ user }) {
  const totalApps = Object.values(STAGE_DATA).reduce((a, b) => a + b, 0);
  const convRate = Math.round(((STAGE_DATA.class + STAGE_DATA.abroad) / totalApps) * 100);
  const visaApproval = 87;

  return (
    <div>
      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "14px", marginBottom: "24px" }}>
        <StatCard label="Total Pipeline" value={totalApps} sub="All stages" color={C.navy} />
        <StatCard label="Conversion Rate" value={`${convRate}%`} sub="Inquiry → Enrolled" color="#7c3aed" />
        <StatCard label="Visa Approval Rate" value={`${visaApproval}%`} sub="This year" color="#16a34a" />
        <StatCard label="Avg. Processing" value="42 days" sub="Inquiry to abroad" color="#d97706" />
        <StatCard label="Revenue (YTD)" value="Rs. 1.4M" sub="Jan–Jun 2026" color={C.gold} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
        {/* Pipeline funnel */}
        <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, padding: "22px" }}>
          <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy, marginBottom: "18px" }}>Pipeline Funnel</div>
          {STAGES.map((s, i) => {
            const count = STAGE_DATA[s.key] || 0;
            const pct = Math.round((count / totalApps) * 100);
            return (
              <div key={s.key} style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "10px" }}>
                <div style={{ width: "110px", fontSize: "12px", fontWeight: "600", color: C.muted }}>{s.label}</div>
                <div style={{ flex: 1, height: "20px", background: C.offWhite, borderRadius: "4px", overflow: "hidden", position: "relative" }}>
                  <div style={{ position: "absolute", inset: 0, width: `${pct}%`, background: s.color + "cc", borderRadius: "4px" }} />
                  <div style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", fontSize: "11px", fontWeight: "700", color: C.navy }}>{count}</div>
                </div>
                <div style={{ width: "36px", fontSize: "12px", color: C.muted, textAlign: "right" }}>{pct}%</div>
              </div>
            );
          })}
        </div>

        {/* Country distribution */}
        <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, padding: "22px" }}>
          <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy, marginBottom: "18px" }}>By Destination</div>
          {COUNTRIES.map(c => {
            const count = COUNTRY_DATA[c.key] || 0;
            const total = Object.values(COUNTRY_DATA).reduce((a, b) => a + b, 0);
            const pct = Math.round((count / total) * 100);
            return (
              <div key={c.key} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                <span style={{ fontSize: "18px", width: "24px" }}>{c.flag}</span>
                <div style={{ width: "80px", fontSize: "12px", fontWeight: "600", color: C.navy }}>{c.key}</div>
                <div style={{ flex: 1, height: "8px", background: C.offWhite, borderRadius: "4px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: C.navy, borderRadius: "4px" }} />
                </div>
                <div style={{ width: "50px", fontSize: "12px", color: C.muted, textAlign: "right" }}>{count} ({pct}%)</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Monthly trend */}
      <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, padding: "22px", marginBottom: "20px" }}>
        <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy, marginBottom: "20px" }}>Monthly Trend (2026)</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "24px" }}>
          {[
            { label: "New Inquiries", key: "inquiries", color: C.navy },
            { label: "Enrolled Students", key: "enrolled", color: "#7c3aed" },
            { label: "Departed Abroad", key: "abroad", color: "#16a34a" },
          ].map(series => (
            <div key={series.key}>
              <div style={{ fontSize: "13px", fontWeight: "700", color: C.navy, marginBottom: "12px" }}>{series.label}</div>
              <BarChart
                data={MONTHLY.map(m => ({ label: m.month, value: m[series.key] }))}
                maxVal={Math.max(...MONTHLY.map(m => m[series.key]))}
                color={series.color}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Visa performance */}
      <div style={{ background: "#fff", borderRadius: "14px", border: `1px solid ${C.border}`, padding: "22px" }}>
        <div style={{ fontSize: "16px", fontWeight: "700", color: C.navy, marginBottom: "18px" }}>Visa Performance by Country</div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ borderBottom: `2px solid ${C.border}` }}>
            {["Country", "Applied", "Approved", "Rejected", "Pending", "Approval Rate"].map(h => <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: "11px", fontWeight: "700", color: C.muted, textTransform: "uppercase" }}>{h}</th>)}
          </tr></thead>
          <tbody>
            {[
              { country: "🇨🇦 Canada",    applied: 32, approved: 28, rejected: 2, pending: 2 },
              { country: "🇦🇺 Australia", applied: 38, approved: 33, rejected: 3, pending: 2 },
              { country: "🇬🇧 UK",        applied: 24, approved: 20, rejected: 2, pending: 2 },
              { country: "🇺🇸 USA",       applied: 18, approved: 14, rejected: 3, pending: 1 },
              { country: "🇯🇵 Japan",     applied: 22, approved: 20, rejected: 1, pending: 1 },
              { country: "🇰🇷 Korea",     applied: 19, approved: 17, rejected: 1, pending: 1 },
            ].map((r, i) => {
              const rate = Math.round((r.approved / r.applied) * 100);
              return (
                <tr key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: "12px 14px", fontSize: "13px", fontWeight: "600", color: C.navy }}>{r.country}</td>
                  <td style={{ padding: "12px 14px", fontSize: "13px", color: C.muted }}>{r.applied}</td>
                  <td style={{ padding: "12px 14px", fontSize: "13px", fontWeight: "600", color: "#16a34a" }}>{r.approved}</td>
                  <td style={{ padding: "12px 14px", fontSize: "13px", fontWeight: "600", color: "#ef4444" }}>{r.rejected}</td>
                  <td style={{ padding: "12px 14px", fontSize: "13px", color: "#d97706" }}>{r.pending}</td>
                  <td style={{ padding: "12px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <div style={{ flex: 1, height: "6px", background: C.offWhite, borderRadius: "3px" }}>
                        <div style={{ height: "100%", width: `${rate}%`, background: rate >= 85 ? "#16a34a" : rate >= 70 ? "#f59e0b" : "#ef4444", borderRadius: "3px" }} />
                      </div>
                      <span style={{ fontSize: "12px", fontWeight: "700", color: rate >= 85 ? "#16a34a" : rate >= 70 ? "#f59e0b" : "#ef4444" }}>{rate}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
