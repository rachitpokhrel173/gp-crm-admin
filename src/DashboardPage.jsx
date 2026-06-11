import { useState, useEffect, useCallback } from "react";
import {
  Users,
  GraduationCap,
  Plane,
  CalendarDays,
  DollarSign,
  TrendingUp,
  Target,
  UserPlus,
  CalendarPlus,
  CheckCircle2,
  Banknote,
  UserCog,
  BarChart2,
  AlertTriangle,
  CheckCheck,
  Calendar,
  CreditCard,
  Globe,
  RefreshCw,
} from "lucide-react";
import { C, STAGES, COUNTRIES, PERMISSIONS } from "./constants";
import {
  supabase,
  fetchDashboardStats,
  fetchStageCounts,
  fetchCountryCounts,
} from "./supabase";

// ─── SHARED HELPERS ────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, sub, color, iconBg, loading }) {
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: "14px",
        border: `1px solid ${C.border}`,
        padding: "20px 22px",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: "11px",
              fontWeight: "700",
              color: C.muted,
              marginBottom: "8px",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            {label}
          </div>
          {loading ? (
            <div
              style={{
                width: "64px",
                height: "28px",
                borderRadius: "6px",
                background: C.border,
                animation: "pulse 1.4s ease-in-out infinite",
              }}
            />
          ) : (
            <div
              style={{
                fontSize: "28px",
                fontWeight: "800",
                color: color || C.navy,
                lineHeight: 1,
              }}
            >
              {value}
            </div>
          )}
          {sub && (
            <div style={{ fontSize: "12px", color: C.muted, marginTop: "5px" }}>{sub}</div>
          )}
        </div>
        <div
          style={{
            width: "42px",
            height: "42px",
            borderRadius: "10px",
            background: iconBg || "#f1f5f9",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            color: color || C.navy,
          }}
        >
          <Icon size={20} strokeWidth={1.8} />
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, action, children, style = {} }) {
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: "14px",
        border: `1px solid ${C.border}`,
        padding: "22px",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "18px",
        }}
      >
        <div style={{ fontSize: "15px", fontWeight: "700", color: C.navy }}>{title}</div>
        {action}
      </div>
      {children}
    </div>
  );
}

function EmptyState({ icon: Icon, message }) {
  return (
    <div
      style={{
        padding: "32px 16px",
        textAlign: "center",
        color: C.muted,
        fontSize: "13px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "10px",
      }}
    >
      <div
        style={{
          width: "44px",
          height: "44px",
          borderRadius: "12px",
          background: "#f1f5f9",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#94a3b8",
        }}
      >
        <Icon size={20} strokeWidth={1.6} />
      </div>
      <span>{message}</span>
    </div>
  );
}

function SkeletonRow({ cols = 4 }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} style={{ padding: "10px" }}>
          <div
            style={{
              height: "14px",
              borderRadius: "4px",
              background: C.border,
              width: i === 0 ? "70%" : "50%",
              animation: "pulse 1.4s ease-in-out infinite",
            }}
          />
        </td>
      ))}
    </tr>
  );
}

// ─── QUICK ACTION CARD ────────────────────────────────────────────────────────

function QuickAction({ icon: Icon, label, sub, iconColor, iconBg, href, onClick }) {
  const [hovered, setHovered] = useState(false);

  return (
    <a
      href={href || "#"}
      onClick={(e) => {
        e.preventDefault();
        onClick?.();
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "12px",
        padding: "14px 16px",
        background: hovered ? C.offWhite : "#fff",
        border: `1px solid ${hovered ? "#c5cfe0" : C.border}`,
        borderRadius: "12px",
        cursor: "pointer",
        textDecoration: "none",
        transition: "border-color 0.15s, background 0.15s",
        userSelect: "none",
      }}
    >
      <div
        style={{
          width: "38px",
          height: "38px",
          borderRadius: "9px",
          background: iconBg,
          color: iconColor,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Icon size={18} strokeWidth={1.8} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontSize: "13px",
            fontWeight: "600",
            color: C.navy,
            lineHeight: 1.3,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {label}
        </div>
        <div style={{ fontSize: "11px", color: C.muted, marginTop: "2px" }}>{sub}</div>
      </div>
    </a>
  );
}

// Priority badge config
const PRIORITY_CONFIG = {
  hot:  { color: "#dc2626", bg: "#fef2f2", label: "Hot" },
  warm: { color: "#d97706", bg: "#fef3c7", label: "Warm" },
  cold: { color: "#2563eb", bg: "#eff6ff", label: "Cold" },
};

// ─── STAFF DASHBOARD ──────────────────────────────────────────────────────────

function StaffDashboard({ user, navigate }) {
  const role = user?.role || "general_staff";
  const canSeeFinance = PERMISSIONS.canViewPayments(role);
  const canSeeReports = PERMISSIONS.canViewReports(role);

  const [stats, setStats] = useState(null);
  const [stageCounts, setStageCounts] = useState({});
  const [countryCounts, setCountryCounts] = useState({});
  const [recentApplicants, setRecentApplicants] = useState([]);
  const [dueTasks, setDueTasks] = useState([]);
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingRecent, setLoadingRecent] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadingAppts, setLoadingAppts] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      const [s, sc, cc] = await Promise.all([
        fetchDashboardStats(),
        fetchStageCounts(),
        fetchCountryCounts(),
      ]);
      setStats(s);
      setStageCounts(sc);
      setCountryCounts(cc);
      setLastRefresh(new Date());
    } catch (err) {
      console.error("Dashboard stats error:", err);
      setError("Could not load statistics. Check your Supabase connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRecentApplicants = useCallback(async () => {
    setLoadingRecent(true);
    try {
      const { data, error } = await supabase
        .from("applicants")
        .select("id, name, country, stage, priority, created_at, updated_at")
        .order("updated_at", { ascending: false })
        .limit(7);
      if (error) throw error;
      setRecentApplicants(data || []);
    } catch (err) {
      console.error("Recent applicants error:", err);
    } finally {
      setLoadingRecent(false);
    }
  }, []);

  const loadDueTasks = useCallback(async () => {
    setLoadingTasks(true);
    try {
      const threeDaysOut = new Date(Date.now() + 3 * 86400000).toISOString().split("T")[0];
      const canSeeAll = ["manager", "admin", "md", "ceo"].includes(role);
      let q = supabase
        .from("tasks")
        .select("id, title, assignee_name, due_date, status, priority")
        .eq("status", "pending")
        .lte("due_date", threeDaysOut)
        .order("due_date", { ascending: true })
        .limit(6);

      if (!canSeeAll && user?.name) {
        q = q.eq("assignee_name", user.name);
      }

      const { data, error } = await q;
      if (error) throw error;
      setDueTasks(data || []);
    } catch (err) {
      console.error("Tasks error:", err);
    } finally {
      setLoadingTasks(false);
    }
  }, [role, user?.name]);

  const loadTodayAppointments = useCallback(async () => {
    setLoadingAppts(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      const { data, error } = await supabase
        .from("appointments")
        .select("id, student_name, type, time, counselor_name, status")
        .eq("date", today)
        .order("time", { ascending: true })
        .limit(5);
      if (error) throw error;
      setTodayAppointments(data || []);
    } catch (err) {
      console.error("Appointments error:", err);
    } finally {
      setLoadingAppts(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    loadRecentApplicants();
    loadDueTasks();
    loadTodayAppointments();
  }, [loadStats, loadRecentApplicants, loadDueTasks, loadTodayAppointments]);

  useEffect(() => {
    const channel = supabase
      .channel("dashboard_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "applicants" }, () => {
        loadStats();
        loadRecentApplicants();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => {
        loadStats();
        loadDueTasks();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments" }, () => {
        loadStats();
        loadTodayAppointments();
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [loadStats, loadRecentApplicants, loadDueTasks, loadTodayAppointments]);

  if (error) {
    return (
      <div
        style={{
          background: "#fef2f2",
          border: "1px solid #fecaca",
          borderRadius: "12px",
          padding: "20px 24px",
          color: C.danger,
          fontSize: "14px",
          display: "flex",
          alignItems: "center",
          gap: "12px",
        }}
      >
        <AlertTriangle size={20} />
        <div>
          <div style={{ fontWeight: "700", marginBottom: "4px" }}>Connection Error</div>
          <div style={{ color: "#b91c1c" }}>{error}</div>
        </div>
        <button
          onClick={() => { setError(null); setLoading(true); loadStats(); }}
          style={{
            marginLeft: "auto",
            padding: "8px 16px",
            border: "none",
            borderRadius: "8px",
            background: C.danger,
            color: "#fff",
            fontSize: "12px",
            fontWeight: "700",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>

      {/* Last refresh */}
      {lastRefresh && (
        <div
          style={{
            fontSize: "11px",
            color: C.muted,
            marginBottom: "14px",
            textAlign: "right",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: "6px",
          }}
        >
          Last updated {lastRefresh.toLocaleTimeString()} ·{" "}
          <span
            onClick={() => {
              setLoading(true);
              loadStats();
              loadRecentApplicants();
              loadDueTasks();
              loadTodayAppointments();
            }}
            style={{
              cursor: "pointer",
              color: C.info,
              fontWeight: "600",
              display: "flex",
              alignItems: "center",
              gap: "3px",
            }}
          >
            <RefreshCw size={11} />
            Refresh
          </span>
        </div>
      )}

      {/* PRIMARY STATS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "16px",
          marginBottom: "16px",
        }}
      >
        <StatCard
          icon={Users}
          label="Total Applicants"
          value={stats?.total_applicants ?? "—"}
          sub="All pipeline stages"
          color={C.navy}
          iconBg="#e8edf6"
          loading={loading}
        />
        <StatCard
          icon={GraduationCap}
          label="Active Students"
          value={stats?.active_students ?? "—"}
          sub="Counseling → Visa"
          color="#7c3aed"
          iconBg="#f3f0ff"
          loading={loading}
        />
        <StatCard
          icon={Plane}
          label="Abroad"
          value={stats?.abroad ?? "—"}
          sub="Successfully departed"
          color="#16a34a"
          iconBg="#f0fdf4"
          loading={loading}
        />
        <StatCard
          icon={CalendarDays}
          label="Today's Appointments"
          value={stats?.appointments_today ?? "—"}
          sub={`${stats?.pending_tasks ?? "—"} tasks pending`}
          color="#d97706"
          iconBg="#fffbeb"
          loading={loading}
        />
      </div>

      {/* FINANCE STATS */}
      {canSeeFinance && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "16px",
            marginBottom: "16px",
          }}
        >
          <StatCard
            icon={DollarSign}
            label="Revenue This Month"
            value={
              stats?.revenue_month != null
                ? `Rs. ${(stats.revenue_month / 1000).toFixed(0)}K`
                : "—"
            }
            sub="Confirmed payments"
            color={C.success}
            iconBg="#f0fdf4"
            loading={loading}
          />
          <StatCard
            icon={TrendingUp}
            label="Visa Approvals (Month)"
            value={stats?.visa_approved_month ?? "—"}
            sub="This calendar month"
            color={C.info}
            iconBg="#eff6ff"
            loading={loading}
          />
          <StatCard
            icon={Target}
            label="Conversion Rate"
            value={
              stats?.total_applicants && stats?.abroad
                ? `${Math.round((stats.abroad / stats.total_applicants) * 100)}%`
                : "—"
            }
            sub="Lead → Abroad"
            color={C.gold}
            iconBg="#fefce8"
            loading={loading}
          />
        </div>
      )}

      {/* PIPELINE + COUNTRIES */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "20px",
          marginBottom: "20px",
        }}
      >
        {/* Pipeline funnel */}
        <SectionCard title="Pipeline Overview">
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  style={{
                    height: "20px",
                    borderRadius: "4px",
                    background: C.border,
                    animation: "pulse 1.4s ease-in-out infinite",
                    width: `${70 + i * 5}%`,
                  }}
                />
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
              {STAGES.map((s) => {
                const count = stageCounts[s.key] || 0;
                const max = Math.max(...Object.values(stageCounts), 1);
                const pct = Math.round((count / max) * 100);
                return (
                  <div key={s.key} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div
                      style={{
                        width: "108px",
                        fontSize: "12px",
                        fontWeight: "600",
                        color: C.muted,
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                      }}
                    >
                      {s.label}
                    </div>
                    <div
                      style={{
                        flex: 1,
                        height: "8px",
                        background: C.border,
                        borderRadius: "4px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${pct}%`,
                          background: s.color,
                          borderRadius: "4px",
                          transition: "width 0.4s ease",
                        }}
                      />
                    </div>
                    <div
                      style={{
                        width: "28px",
                        fontSize: "13px",
                        fontWeight: "700",
                        color: count > 0 ? C.navy : C.muted,
                        textAlign: "right",
                        flexShrink: 0,
                      }}
                    >
                      {count}
                    </div>
                  </div>
                );
              })}
              {Object.keys(stageCounts).length === 0 && (
                <EmptyState icon={BarChart2} message="No applicants in pipeline yet" />
              )}
            </div>
          )}
        </SectionCard>

        {/* Country breakdown */}
        <SectionCard title="Destination Countries">
          {loading ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  style={{
                    height: "44px",
                    borderRadius: "8px",
                    background: C.border,
                    animation: "pulse 1.4s ease-in-out infinite",
                  }}
                />
              ))}
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              {COUNTRIES.filter((c) => (countryCounts[c.key] || 0) > 0)
                .sort((a, b) => (countryCounts[b.key] || 0) - (countryCounts[a.key] || 0))
                .slice(0, 8)
                .map((c) => {
                  const count = countryCounts[c.key] || 0;
                  const total = Object.values(countryCounts).reduce((a, b) => a + b, 0) || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div
                      key={c.key}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "8px 10px",
                        background: C.offWhite,
                        borderRadius: "8px",
                      }}
                    >
                      <div
                        style={{
                          width: "28px",
                          height: "28px",
                          borderRadius: "6px",
                          background: "#e8edf6",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <Globe size={14} color={C.navy} strokeWidth={1.8} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: "12px",
                            fontWeight: "600",
                            color: C.navy,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {c.key}
                        </div>
                        <div style={{ fontSize: "11px", color: C.muted }}>
                          {pct}% · {count}
                        </div>
                      </div>
                    </div>
                  );
                })}
              {Object.keys(countryCounts).length === 0 && (
                <div style={{ gridColumn: "1 / -1" }}>
                  <EmptyState icon={Globe} message="No destination data yet" />
                </div>
              )}
            </div>
          )}
        </SectionCard>
      </div>

      {/* RECENT APPLICANTS + TASKS/APPOINTMENTS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.3fr 1fr",
          gap: "20px",
          marginBottom: "20px",
        }}
      >
        {/* Recent applicants */}
        <SectionCard title="Recent Applicants">
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                {["Name", "Destination", "Stage", "Priority"].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: "left",
                      padding: "6px 10px",
                      fontSize: "10px",
                      fontWeight: "700",
                      color: C.muted,
                      textTransform: "uppercase",
                      letterSpacing: "0.4px",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loadingRecent
                ? [...Array(5)].map((_, i) => <SkeletonRow key={i} cols={4} />)
                : recentApplicants.length === 0
                ? (
                  <tr>
                    <td colSpan={4}>
                      <EmptyState icon={Users} message="No applicants yet — add your first one" />
                    </td>
                  </tr>
                )
                : recentApplicants.map((r) => {
                    const stage = STAGES.find((s) => s.key === r.stage);
                    const countryObj = COUNTRIES.find((c) => c.key === r.country);
                    const prio = r.priority;
                    const pc = PRIORITY_CONFIG[prio];
                    const updatedAgo = r.updated_at ? getRelativeTime(r.updated_at) : "—";
                    return (
                      <tr key={r.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                        <td style={{ padding: "10px" }}>
                          <div style={{ fontSize: "13px", fontWeight: "600", color: C.navy }}>
                            {r.name}
                          </div>
                          <div style={{ fontSize: "11px", color: C.muted }}>{updatedAgo}</div>
                        </td>
                        <td style={{ padding: "10px" }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                              fontSize: "13px",
                              color: C.muted,
                            }}
                          >
                            <Globe size={12} strokeWidth={1.8} />
                            {r.country || "—"}
                          </div>
                        </td>
                        <td style={{ padding: "10px" }}>
                          {stage ? (
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: "600",
                                color: stage.color,
                                background: stage.bg,
                                padding: "3px 8px",
                                borderRadius: "20px",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {stage.label}
                            </span>
                          ) : (
                            <span style={{ fontSize: "12px", color: C.muted }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: "10px" }}>
                          {pc ? (
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: "600",
                                color: pc.color,
                                background: pc.bg,
                                padding: "3px 8px",
                                borderRadius: "20px",
                              }}
                            >
                              {pc.label}
                            </span>
                          ) : (
                            <span style={{ color: C.muted, fontSize: "12px" }}>—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </SectionCard>

        {/* Tasks + Appointments stacked */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Due tasks */}
          <SectionCard
            title="Due Tasks"
            action={
              dueTasks.filter((t) => isUrgent(t.due_date)).length > 0 && (
                <span
                  style={{
                    fontSize: "11px",
                    color: C.danger,
                    fontWeight: "700",
                    background: "#fef2f2",
                    padding: "3px 10px",
                    borderRadius: "20px",
                  }}
                >
                  {dueTasks.filter((t) => isUrgent(t.due_date)).length} urgent
                </span>
              )
            }
          >
            {loadingTasks ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    style={{
                      height: "56px",
                      borderRadius: "8px",
                      background: C.border,
                      animation: "pulse 1.4s ease-in-out infinite",
                    }}
                  />
                ))}
              </div>
            ) : dueTasks.length === 0 ? (
              <EmptyState icon={CheckCheck} message="No tasks due in the next 3 days" />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {dueTasks.map((t) => {
                  const urgent = isUrgent(t.due_date);
                  const dueLabel = formatDueDate(t.due_date);
                  return (
                    <div
                      key={t.id}
                      style={{
                        padding: "11px 13px",
                        background: urgent ? "#fef2f2" : C.offWhite,
                        borderRadius: "9px",
                        border: `1px solid ${urgent ? "#fecaca" : C.border}`,
                      }}
                    >
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: "600",
                          color: C.navy,
                          marginBottom: "4px",
                          lineHeight: 1.3,
                        }}
                      >
                        {t.title}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <div style={{ fontSize: "11px", color: C.muted }}>
                          {t.assignee_name || "Unassigned"}
                        </div>
                        <div
                          style={{
                            fontSize: "11px",
                            fontWeight: "700",
                            color: urgent ? C.danger : C.muted,
                          }}
                        >
                          {dueLabel}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          {/* Today's appointments */}
          <SectionCard title="Today's Appointments">
            {loadingAppts ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {[...Array(2)].map((_, i) => (
                  <div
                    key={i}
                    style={{
                      height: "50px",
                      borderRadius: "8px",
                      background: C.border,
                      animation: "pulse 1.4s ease-in-out infinite",
                    }}
                  />
                ))}
              </div>
            ) : todayAppointments.length === 0 ? (
              <EmptyState icon={Calendar} message="No appointments scheduled today" />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {todayAppointments.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      padding: "10px 12px",
                      background: C.offWhite,
                      borderRadius: "9px",
                      border: `1px solid ${C.border}`,
                    }}
                  >
                    <div style={{ width: "44px", textAlign: "center", flexShrink: 0 }}>
                      <div style={{ fontSize: "11px", fontWeight: "800", color: C.navy }}>
                        {a.time || "—"}
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: "600",
                          color: C.navy,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {a.student_name || "—"}
                      </div>
                      <div style={{ fontSize: "11px", color: C.muted }}>
                        {a.type || "Meeting"} · {a.counselor_name || ""}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: "700",
                        color:
                          a.status === "completed" ? "#16a34a"
                          : a.status === "cancelled" ? C.danger
                          : C.info,
                        background:
                          a.status === "completed" ? "#dcfce7"
                          : a.status === "cancelled" ? "#fef2f2"
                          : "#dbeafe",
                        padding: "2px 8px",
                        borderRadius: "20px",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                      }}
                    >
                      {a.status || "scheduled"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <SectionCard title="Quick Actions">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "10px",
          }}
        >
          {PERMISSIONS.canAddApplicant(role) && (
            <QuickAction
              icon={UserPlus}
              label="Add applicant"
              sub="Start a new application"
              iconColor="#1a3060"
              iconBg="#e8edf6"
              href="/applicants/new"
              onClick={() => navigate?.("/applicants/new")}
            />
          )}
          <QuickAction
            icon={CalendarPlus}
            label="Schedule appointment"
            sub="Book a counseling session"
            iconColor="#534AB7"
            iconBg="#EEEDFE"
            href="/appointments/new"
            onClick={() => navigate?.("/appointments/new")}
          />
          <QuickAction
            icon={CheckCircle2}
            label="Create task"
            sub="Assign work to a staff member"
            iconColor="#854F0B"
            iconBg="#FAEEDA"
            href="/tasks/new"
            onClick={() => navigate?.("/tasks/new")}
          />
          {PERMISSIONS.canViewPayments(role) && (
            <QuickAction
              icon={Banknote}
              label="Record payment"
              sub="Log a fee or installment"
              iconColor="#3B6D11"
              iconBg="#EAF3DE"
              href="/payments/new"
              onClick={() => navigate?.("/payments/new")}
            />
          )}
          {PERMISSIONS.canManageStaff(role) && (
            <QuickAction
              icon={UserCog}
              label="Add staff member"
              sub="Invite a new team member"
              iconColor="#185FA5"
              iconBg="#E6F1FB"
              href="/staff/new"
              onClick={() => navigate?.("/staff/new")}
            />
          )}
          {canSeeReports && (
            <QuickAction
              icon={BarChart2}
              label="View reports"
              sub="Pipeline & revenue analytics"
              iconColor="#993C1D"
              iconBg="#FAECE7"
              href="/reports"
              onClick={() => navigate?.("/reports")}
            />
          )}
        </div>
      </SectionCard>
    </div>
  );
}

// ─── STUDENT DASHBOARD ────────────────────────────────────────────────────────

function StudentDashboard({ user }) {
  const [student, setStudent] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      if (!user?.applicant_id) {
        setError("No student profile linked to your account. Contact your counselor.");
        setLoading(false);
        return;
      }
      try {
        const [
          { data: applicant, error: ae },
          { data: appts },
          { data: pays },
        ] = await Promise.all([
          supabase.from("applicants").select("*").eq("id", user.applicant_id).single(),
          supabase
            .from("appointments")
            .select("*")
            .eq("applicant_id", user.applicant_id)
            .gte("date", new Date().toISOString().split("T")[0])
            .order("date", { ascending: true })
            .limit(3),
          supabase
            .from("payments")
            .select("*")
            .eq("applicant_id", user.applicant_id)
            .order("date", { ascending: false })
            .limit(5),
        ]);
        if (ae) throw ae;
        setStudent(applicant);
        setAppointments(appts || []);
        setPayments(pays || []);
      } catch (err) {
        console.error("Student dashboard error:", err);
        setError("Could not load your profile. Please try again.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user?.applicant_id]);

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            style={{
              height: "100px",
              borderRadius: "14px",
              background: C.border,
              animation: "pulse 1.4s ease-in-out infinite",
            }}
          />
        ))}
        <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          background: "#fef2f2",
          border: "1px solid #fecaca",
          borderRadius: "12px",
          padding: "24px",
          color: C.danger,
          textAlign: "center",
        }}
      >
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "8px" }}>
          <AlertTriangle size={24} />
        </div>
        <div style={{ fontWeight: "700", marginBottom: "4px" }}>Profile Not Found</div>
        <div style={{ fontSize: "13px", color: "#b91c1c" }}>{error}</div>
      </div>
    );
  }

  if (!student) return null;

  const stage = STAGES.find((s) => s.key === student.stage) || STAGES[0];
  const stageIdx = STAGES.findIndex((s) => s.key === student.stage);
  const progressPct = Math.round(((stageIdx + 1) / STAGES.length) * 100);
  const countryObj = COUNTRIES.find((c) => c.key === student.country);
  const totalPaid = payments
    .filter((p) => p.status === "paid")
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalDue = payments
    .filter((p) => p.status === "pending")
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);

  return (
    <div>
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }`}</style>

      {/* Welcome banner */}
      <div
        style={{
          background: `linear-gradient(135deg, ${C.navy} 0%, #1a3060 100%)`,
          borderRadius: "16px",
          padding: "28px 32px",
          color: "#fff",
          marginBottom: "20px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: "-20px",
            top: "-20px",
            width: "160px",
            height: "160px",
            borderRadius: "50%",
            background: "rgba(212,160,23,0.15)",
          }}
        />
        <div style={{ fontSize: "13px", color: "rgba(255,255,255,0.6)", marginBottom: "4px" }}>
          Welcome back
        </div>
        <div style={{ fontSize: "24px", fontWeight: "800", marginBottom: "12px" }}>
          {student.name}
        </div>
        <div style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)" }}>Destination</div>
            <div style={{ fontSize: "14px", fontWeight: "700" }}>{student.country || "Not set"}</div>
          </div>
          {student.university && (
            <div>
              <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)" }}>University</div>
              <div style={{ fontSize: "14px", fontWeight: "700" }}>{student.university}</div>
            </div>
          )}
          {student.intake && (
            <div>
              <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)" }}>Intake</div>
              <div style={{ fontSize: "14px", fontWeight: "700" }}>{student.intake}</div>
            </div>
          )}
          {student.counselor_name && (
            <div>
              <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)" }}>Counselor</div>
              <div style={{ fontSize: "14px", fontWeight: "700" }}>{student.counselor_name}</div>
            </div>
          )}
        </div>
      </div>

      {/* Application progress */}
      <SectionCard title="Application Progress" style={{ marginBottom: "20px" }}>
        <div style={{ marginBottom: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
            <span
              style={{
                fontSize: "13px",
                fontWeight: "600",
                color: stage.color,
                background: stage.bg,
                padding: "3px 10px",
                borderRadius: "20px",
              }}
            >
              {stage.label}
            </span>
            <span style={{ fontSize: "13px", fontWeight: "700", color: C.navy }}>
              {progressPct}% complete
            </span>
          </div>
          <div
            style={{
              height: "10px",
              background: C.border,
              borderRadius: "5px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progressPct}%`,
                background: `linear-gradient(90deg, ${C.navy}, ${stage.color})`,
                borderRadius: "5px",
                transition: "width 0.6s ease",
              }}
            />
          </div>
        </div>
        <div style={{ display: "flex", gap: "4px", overflowX: "auto", paddingBottom: "4px" }}>
          {STAGES.map((s, idx) => {
            const done = idx < stageIdx;
            const active = idx === stageIdx;
            return (
              <div
                key={s.key}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "4px",
                  flex: "1 0 auto",
                  minWidth: "60px",
                }}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "50%",
                    background: done ? C.success : active ? s.color : C.border,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: done || active ? "#fff" : C.muted,
                    fontSize: "11px",
                    fontWeight: "800",
                    transition: "all 0.3s",
                  }}
                >
                  {done ? "✓" : idx + 1}
                </div>
                <div
                  style={{
                    fontSize: "9px",
                    fontWeight: active ? "700" : "500",
                    color: active ? s.color : done ? C.success : C.muted,
                    textAlign: "center",
                    lineHeight: 1.2,
                  }}
                >
                  {s.label}
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* Stats row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        <StatCard
          icon={Users}
          label="Documents"
          value={
            student.documents
              ? (() => {
                  const docs = student.documents;
                  const submitted = Object.values(docs).filter((v) => v === "submitted").length;
                  const required = Object.values(docs).filter((v) => v !== "not_required").length;
                  return `${submitted}/${required}`;
                })()
              : "—"
          }
          sub={
            student.documents
              ? (() => {
                  const missing = Object.values(student.documents).filter((v) => v === "missing").length;
                  return missing > 0 ? `${missing} still missing` : "All submitted";
                })()
              : undefined
          }
          color={
            student.documents
              ? Object.values(student.documents).filter((v) => v === "missing").length > 0
                ? C.danger
                : C.success
              : C.navy
          }
          iconBg="#e8edf6"
        />
        <StatCard
          icon={Banknote}
          label="Amount Paid"
          value={`Rs. ${(totalPaid / 1000).toFixed(0)}K`}
          sub={totalDue > 0 ? `Rs. ${(totalDue / 1000).toFixed(0)}K due` : undefined}
          color={C.success}
          iconBg="#f0fdf4"
        />
        <StatCard
          icon={CalendarDays}
          label="Next Appointment"
          value={
            appointments.length > 0
              ? new Date(appointments[0].date).toLocaleDateString("en-NP", {
                  month: "short",
                  day: "numeric",
                })
              : "—"
          }
          sub={
            appointments.length > 0
              ? `${appointments[0].time} · ${appointments[0].type || "Meeting"}`
              : "No upcoming"
          }
          color={C.navy}
          iconBg="#fffbeb"
        />
      </div>

      {/* Upcoming appointments + recent payments */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
        <SectionCard title="Upcoming Appointments">
          {appointments.length === 0 ? (
            <EmptyState icon={Calendar} message="No upcoming appointments" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {appointments.map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: "flex",
                    gap: "12px",
                    padding: "12px",
                    background: "#dbeafe",
                    borderRadius: "10px",
                    border: "1px solid #bfdbfe",
                  }}
                >
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "8px",
                      background: C.info,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fff",
                      flexShrink: 0,
                    }}
                  >
                    <div style={{ fontSize: "13px", fontWeight: "800", lineHeight: 1 }}>
                      {new Date(a.date).getDate()}
                    </div>
                    <div style={{ fontSize: "8px", fontWeight: "600", opacity: 0.8 }}>
                      {new Date(a.date).toLocaleString("en", { month: "short" }).toUpperCase()}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: C.navy }}>
                      {a.type || "Appointment"}
                    </div>
                    <div style={{ fontSize: "12px", color: C.muted }}>
                      {a.time} · {a.counselor_name || "Counselor"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Recent Payments">
          {payments.length === 0 ? (
            <EmptyState icon={CreditCard} message="No payment records yet" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {payments.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    background: C.offWhite,
                    borderRadius: "9px",
                    border: `1px solid ${C.border}`,
                  }}
                >
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: "600", color: C.navy }}>
                      {p.description || p.type || "Payment"}
                    </div>
                    <div style={{ fontSize: "11px", color: C.muted }}>
                      {p.date
                        ? new Date(p.date).toLocaleDateString("en-NP", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })
                        : "—"}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div
                      style={{
                        fontSize: "13px",
                        fontWeight: "700",
                        color: p.status === "paid" ? C.success : C.warning,
                      }}
                    >
                      Rs. {Number(p.amount).toLocaleString()}
                    </div>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: "700",
                        color: p.status === "paid" ? "#16a34a" : "#d97706",
                        background: p.status === "paid" ? "#dcfce7" : "#fef3c7",
                        padding: "1px 6px",
                        borderRadius: "20px",
                      }}
                    >
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Notes from counselor */}
      {student.notes && (
        <SectionCard title="Notes from Your Counselor" style={{ marginTop: "20px" }}>
          <div
            style={{
              padding: "14px 16px",
              background: "#fef9ec",
              borderRadius: "10px",
              border: "1px solid #fde68a",
              fontSize: "13px",
              color: "#92400e",
              lineHeight: 1.6,
            }}
          >
            {student.notes}
          </div>
        </SectionCard>
      )}
    </div>
  );
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function getRelativeTime(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(isoString).toLocaleDateString("en-NP", { month: "short", day: "numeric" });
}

function isUrgent(dueDateStr) {
  if (!dueDateStr) return false;
  const today = new Date().toISOString().split("T")[0];
  return dueDateStr <= today;
}

function formatDueDate(dueDateStr) {
  if (!dueDateStr) return "—";
  const today = new Date().toISOString().split("T")[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
  if (dueDateStr === today) return "Today";
  if (dueDateStr === tomorrow) return "Tomorrow";
  return new Date(dueDateStr).toLocaleDateString("en-NP", { month: "short", day: "numeric" });
}

// ─── MAIN EXPORT ──────────────────────────────────────────────────────────────

export default function DashboardPage({ user, navigate }) {
  const role = user?.role;

  if (role === "student") {
    return <StudentDashboard user={user} />;
  }

  return <StaffDashboard user={user} navigate={navigate} />;
}