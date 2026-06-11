import {
  LayoutDashboard,
  Users,
  GraduationCap,
  PersonStanding,
  CalendarDays,
  CheckSquare,
  FileText,
  Plane,
  School,
  Wallet,
  UserCircle,
  BarChart2,
  Settings,
  LogOut,
} from "lucide-react";
import { C, ROLES, PERMISSIONS } from "./constants";

const ALL_PAGES = [
  { section: "Overview",    items: [{ id: "dashboard",    label: "Dashboard",        icon: LayoutDashboard }] },
  { section: "Pipeline",    items: [
    { id: "applicants",   label: "Applicants",       icon: Users },
    { id: "students",     label: "Students",         icon: GraduationCap },
    { id: "visitors",     label: "Walk-ins",         icon: PersonStanding },
  ]},
  { section: "Operations",  items: [
    { id: "appointments", label: "Appointments",     icon: CalendarDays },
    { id: "tasks",        label: "Tasks",            icon: CheckSquare },
    { id: "documents",    label: "Documents",        icon: FileText },
  ]},
  { section: "Programs",    items: [
    { id: "abroad",       label: "Abroad Section",   icon: Plane },
    { id: "classes",      label: "Classes & Tests",  icon: School },
  ]},
  { section: "Finance & HR",items: [
    { id: "payments",     label: "Payments",         icon: Wallet },
    { id: "staff",        label: "Staff",            icon: UserCircle },
  ]},
  { section: "Analytics",   items: [
    { id: "reports",      label: "Reports",          icon: BarChart2 },
    { id: "settings",     label: "Settings",         icon: Settings },
  ]},
];

export default function Sidebar({ activePage, onNavigate, user, onLogout }) {
  const role = user?.role || "general_staff";
  const allowedPages = PERMISSIONS.pages[role] || [];
  const roleInfo = ROLES[role];

  return (
    <div style={{
      width: "240px", minHeight: "100vh", background: C.navy, display: "flex",
      flexDirection: "column", flexShrink: 0, position: "sticky", top: 0, height: "100vh", overflow: "auto",
    }}>
      {/* Logo */}
      <div style={{ padding: "22px 20px 14px" }}>
        <div style={{ fontSize: "17px", fontWeight: "800", color: C.white, letterSpacing: "-0.3px" }}>
          Global <span style={{ color: C.gold }}>Pathway</span>
        </div>
        <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)", marginTop: "1px", letterSpacing: "0.5px", textTransform: "uppercase" }}>CRM Platform</div>
      </div>

      {/* User card */}
      <div style={{ margin: "0 12px 14px", background: "rgba(255,255,255,0.07)", borderRadius: "10px", padding: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: roleInfo?.color || C.gold, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: "700", color: C.white, flexShrink: 0 }}>
            {(user?.name || "U").split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: "12px", fontWeight: "700", color: C.white, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user?.name || "User"}</div>
            <div style={{ fontSize: "10px", color: roleInfo?.color || C.gold, fontWeight: "600", marginTop: "1px" }}>{roleInfo?.label || role}</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "0 8px", overflow: "auto" }}>
        {ALL_PAGES.map(section => {
          const visibleItems = section.items.filter(item => allowedPages.includes(item.id));
          if (visibleItems.length === 0) return null;
          return (
            <div key={section.section} style={{ marginBottom: "6px" }}>
              <div style={{ fontSize: "9px", fontWeight: "700", color: "rgba(255,255,255,0.3)", letterSpacing: "1px", textTransform: "uppercase", padding: "10px 12px 4px" }}>
                {section.section}
              </div>
              {visibleItems.map(item => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button key={item.id} onClick={() => onNavigate(item.id)} style={{
                    display: "flex", alignItems: "center", gap: "9px", width: "100%",
                    padding: "9px 12px", border: "none", borderRadius: "7px", cursor: "pointer",
                    background: isActive ? "rgba(255,255,255,0.13)" : "transparent",
                    color: isActive ? C.white : "rgba(255,255,255,0.55)",
                    fontSize: "13px", fontWeight: isActive ? "600" : "400",
                    fontFamily: "'Plus Jakarta Sans', sans-serif", textAlign: "left",
                    marginBottom: "1px", transition: "all 0.12s",
                  }}>
                    <Icon size={15} strokeWidth={isActive ? 2.2 : 1.8} style={{ flexShrink: 0, opacity: isActive ? 1 : 0.8 }} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Logout */}
      <button onClick={onLogout} style={{
        margin: "8px 8px 18px", padding: "10px 12px", border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: "8px", background: "transparent", color: "rgba(255,255,255,0.45)",
        cursor: "pointer", fontSize: "12px", fontFamily: "'Plus Jakarta Sans', sans-serif",
        display: "flex", alignItems: "center", gap: "8px",
      }}>
        <LogOut size={14} strokeWidth={1.8} />
        <span>Sign out</span>
      </button>
    </div>
  );
}