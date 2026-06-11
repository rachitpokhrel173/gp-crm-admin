import { useState } from "react";
import { C, ROLES, PERMISSIONS } from "./constants";
import Sidebar from "./Sidebar";
import DashboardPage from "./DashboardPage";
import ApplicantsPage from "./ApplicantsPage";
import PaymentsPage from "./PaymentsPage";
import ReportsPage from "./ReportsPage";
import StaffPage from "./StaffPage";
import { TasksPage, AppointmentsPage } from "./TasksAptPages";
import { StudentsPage, VisitorsPage, DocumentsPage, AbroadPage, ClassesPage, SettingsPage } from "./OtherPages";

const PAGE_TITLES = {
  dashboard:    { title: "Dashboard",          sub: "Overview of your consultancy" },
  applicants:   { title: "Applicants",         sub: "Full student pipeline" },
  students:     { title: "Students",           sub: "Enrolled & abroad students" },
  visitors:     { title: "Walk-ins",           sub: "Today's visitors & drop-ins" },
  appointments: { title: "Appointments",       sub: "Scheduled sessions" },
  tasks:        { title: "Tasks",              sub: "Team task list" },
  documents:    { title: "Documents",          sub: "Document status by student" },
  abroad:       { title: "Abroad Section",     sub: "Students currently overseas" },
  classes:      { title: "Classes & Tests",    sub: "Language classes and test dates" },
  payments:     { title: "Payments",           sub: "Fee records and receipts" },
  staff:        { title: "Staff",              sub: "Team members and roles" },
  reports:      { title: "Reports & Analytics",sub: "Business intelligence" },
  settings:     { title: "Settings",           sub: "System configuration" },
};

export default function AdminCRM({ user, onLogout }) {
  const [activePage, setActivePage] = useState("dashboard");
  const role = user?.role || "general_staff";
  const roleInfo = ROLES[role];
  const allowed = PERMISSIONS.pages[role] || [];
  const pageInfo = PAGE_TITLES[activePage] || {};

  function navigate(page) {
    if (!allowed.includes(page)) return;
    setActivePage(page);
  }

  function renderPage() {
    switch (activePage) {
      case "dashboard":    return <DashboardPage user={user} />;
      case "applicants":   return <ApplicantsPage user={user} />;
      case "students":     return <StudentsPage user={user} />;
      case "visitors":     return <VisitorsPage user={user} onNavigate={navigate} />;
      case "appointments": return <AppointmentsPage user={user} />;
      case "tasks":        return <TasksPage user={user} />;
      case "documents":    return <DocumentsPage user={user} />;
      case "abroad":       return <AbroadPage user={user} />;
      case "classes":      return <ClassesPage user={user} />;
      case "payments":     return <PaymentsPage user={user} />;
      case "staff":        return <StaffPage user={user} />;
      case "reports":      return <ReportsPage user={user} />;
      case "settings":     return <SettingsPage user={user} />;
      default:             return <DashboardPage user={user} />;
    }
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Plus Jakarta Sans', sans-serif", background: C.offWhite }}>
      <Sidebar activePage={activePage} onNavigate={navigate} user={user} onLogout={onLogout} />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Top bar */}
        <div style={{ background: "#fff", borderBottom: `1px solid ${C.border}`, padding: "14px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, position: "sticky", top: 0, zIndex: 10 }}>
          <div>
            <div style={{ fontSize: "20px", fontWeight: "800", color: C.navy, lineHeight: 1.2 }}>{pageInfo.title}</div>
            <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px" }}>{pageInfo.sub}</div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {/* Role badge */}
            <span style={{ fontSize: "11px", fontWeight: "700", color: roleInfo?.color, background: roleInfo?.bg, padding: "4px 12px", borderRadius: "20px" }}>
              {roleInfo?.label || role}
            </span>

            {/* Notification bell */}
            <div style={{ position: "relative" }}>
              <button style={{ width: "36px", height: "36px", border: `1.5px solid ${C.border}`, borderRadius: "8px", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px" }}>🔔</button>
              <span style={{ position: "absolute", top: "-4px", right: "-4px", width: "14px", height: "14px", background: C.danger, borderRadius: "50%", fontSize: "8px", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "700" }}>3</span>
            </div>

            {/* Avatar */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "5px 10px", border: `1.5px solid ${C.border}`, borderRadius: "8px", cursor: "pointer" }}>
              <div style={{ width: "26px", height: "26px", borderRadius: "50%", background: C.navy, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: "700", color: "#fff" }}>
                {(user?.name || "U").split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase()}
              </div>
              <span style={{ fontSize: "13px", fontWeight: "600", color: C.navy, maxWidth: "120px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.name}</span>
            </div>
          </div>
        </div>

        {/* Page content */}
        <div style={{ flex: 1, padding: "24px 28px", overflow: "auto" }}>
          {renderPage()}
        </div>
      </div>
    </div>
  );
}