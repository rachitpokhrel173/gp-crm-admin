// ─── SUPABASE CONFIG ──────────────────────────────────────────────────────────
// Replace these with your actual GP CRM Supabase project credentials
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://YOUR_PROJECT.supabase.co";
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "YOUR_ANON_KEY";

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────
export const C = {
  navy:      "#0d1f4e",
  navyDark:  "#091537",
  navyLight: "#1a3060",
  gold:      "#d4a017",
  goldLight: "#f0b429",
  white:     "#ffffff",
  offWhite:  "#f7f8fc",
  surface:   "#ffffff",
  border:    "#e2e8f0",
  muted:     "#64748b",
  danger:    "#ef4444",
  success:   "#22c55e",
  warning:   "#f59e0b",
  info:      "#3b82f6",
};

// ─── ROLE HIERARCHY (highest = most access) ──────────────────────────────────
export const ROLES = {
  student:         { label: "Student",               level: 0, color: "#6366f1", bg: "#eef2ff" },
  front_desk:      { label: "Front Desk Officer",    level: 1, color: "#0ea5e9", bg: "#e0f2fe" },
  general_staff:   { label: "General Staff",         level: 1, color: "#0ea5e9", bg: "#e0f2fe" },
  counselor:       { label: "Education/Visa Counselor", level: 2, color: "#8b5cf6", bg: "#ede9fe" },
  documentation:   { label: "Documentation Officer", level: 2, color: "#8b5cf6", bg: "#ede9fe" },
  manager:         { label: "Manager",               level: 3, color: "#f59e0b", bg: "#fef3c7" },
  admin:           { label: "Administrative (Accounts)", level: 3, color: "#f59e0b", bg: "#fef3c7" },
  md:              { label: "Managing Director",     level: 4, color: "#d4a017", bg: "#fefce8" },
  ceo:             { label: "CEO / Founder",         level: 5, color: "#0d1f4e", bg: "#e0e7ff" },
};

// ─── PIPELINE STAGES ─────────────────────────────────────────────────────────
export const STAGES = [
  { key: "lead",          label: "Lead",          color: "#64748b", bg: "#f1f5f9" },
  { key: "inquiring",     label: "Inquiring",     color: "#0ea5e9", bg: "#e0f2fe" },
  { key: "counseling",    label: "Counseling",    color: "#8b5cf6", bg: "#ede9fe" },
  { key: "documentation", label: "Documentation", color: "#f59e0b", bg: "#fef3c7" },
  { key: "applied",       label: "Applied",       color: "#3b82f6", bg: "#dbeafe" },
  { key: "visa",          label: "Visa Process",  color: "#d97706", bg: "#fef3c7" },
  { key: "class",         label: "Class/Enrolled",color: "#7c3aed", bg: "#ede9fe" },
  { key: "abroad",        label: "Abroad",        color: "#16a34a", bg: "#dcfce7" },
];

// ─── VISA STATUSES ────────────────────────────────────────────────────────────
export const VISA_STATUSES = [
  { key: "",           label: "—" },
  { key: "pending",    label: "Pending",    color: "#64748b" },
  { key: "preparing",  label: "Preparing",  color: "#f59e0b" },
  { key: "submitted",  label: "Submitted",  color: "#3b82f6" },
  { key: "processing", label: "Processing", color: "#8b5cf6" },
  { key: "approved",   label: "Approved",   color: "#16a34a" },
  { key: "rejected",   label: "Rejected",   color: "#ef4444" },
];

// ─── COUNTRIES ────────────────────────────────────────────────────────────────
export const COUNTRIES = [
  { key: "Australia", flag: "🇦🇺" },
  { key: "Canada",    flag: "🇨🇦" },
  { key: "UK",        flag: "🇬🇧" },
  { key: "USA",       flag: "🇺🇸" },
  { key: "Japan",     flag: "🇯🇵" },
  { key: "Korea",     flag: "🇰🇷" },
  { key: "Finland",   flag: "🇫🇮" },
  { key: "Germany",   flag: "🇩🇪" },
  { key: "New Zealand", flag: "🇳🇿" },
  { key: "Others",    flag: "🌍" },
];

// ─── DOCUMENTS CHECKLIST ─────────────────────────────────────────────────────
export const DOCS_REQUIRED = [
  { id: "passport",        label: "Passport (valid 2+ years)" },
  { id: "academic",        label: "Academic Transcripts & Certificates" },
  { id: "bank_statement",  label: "Bank Statement (6 months)" },
  { id: "bank_balance",    label: "Bank Balance Certificate" },
  { id: "sop",             label: "Statement of Purpose (SOP)" },
  { id: "cv",              label: "CV / Resume" },
  { id: "photos",          label: "Digital Photos (Passport size)" },
  { id: "medical",         label: "Medical Certificate" },
  { id: "language_test",   label: "Language Test Score (IELTS/TOPIK/JLPT/PTE)" },
  { id: "employment",      label: "Employment Certificate / NOC" },
  { id: "recommendation",  label: "Recommendation Letters" },
  { id: "police_report",   label: "Police Clearance Certificate" },
  { id: "birth_cert",      label: "Birth Certificate" },
  { id: "citizenship",     label: "Citizenship / NID" },
];

// ─── PRIORITIES ───────────────────────────────────────────────────────────────
export const PRIORITIES = [
  { key: "hot",    label: "🔴 Hot",  color: "#ef4444" },
  { key: "warm",   label: "🟠 Warm", color: "#f59e0b" },
  { key: "cold",   label: "🔵 Cold", color: "#3b82f6" },
  { key: "none",   label: "—",       color: "#94a3b8" },
];

// ─── LEAD SOURCES ─────────────────────────────────────────────────────────────
export const SOURCES = [
  "Walk-in", "Referral", "Social Media", "Website", "Exhibition", "Cold Call", "Other"
];

// ─── PERMISSIONS BY ROLE ─────────────────────────────────────────────────────
export const PERMISSIONS = {
  // Pages each role can access
  pages: {
    student:       ["student_dashboard"],
    front_desk:    ["dashboard", "applicants", "visitors", "appointments", "tasks"],
    general_staff: ["dashboard", "applicants", "visitors", "appointments", "tasks"],
    counselor:     ["dashboard", "applicants", "students", "visitors", "appointments", "tasks", "documents", "abroad", "classes"],
    documentation: ["dashboard", "applicants", "students", "documents", "tasks"],
    manager:       ["dashboard", "applicants", "students", "visitors", "appointments", "tasks", "documents", "abroad", "classes", "payments", "staff", "reports"],
    admin:         ["dashboard", "applicants", "students", "payments", "reports", "staff"],
    md:            ["dashboard", "applicants", "students", "visitors", "appointments", "tasks", "documents", "abroad", "classes", "payments", "staff", "reports", "settings"],
    ceo:           ["dashboard", "applicants", "students", "visitors", "appointments", "tasks", "documents", "abroad", "classes", "payments", "staff", "reports", "settings"],
  },
  // Actions
  canAddApplicant:    (role) => ["counselor", "front_desk", "general_staff", "manager", "admin", "md", "ceo"].includes(role),
  canEditApplicant:   (role) => ["counselor", "documentation", "manager", "admin", "md", "ceo"].includes(role),
  canDeleteApplicant: (role) => ["manager", "md", "ceo"].includes(role),
  canViewPayments:    (role) => ["admin", "manager", "md", "ceo"].includes(role),
  canAddPayment:      (role) => ["admin", "manager", "md", "ceo"].includes(role),
  canManageStaff:     (role) => ["manager", "md", "ceo"].includes(role),
  canViewReports:     (role) => ["manager", "admin", "md", "ceo"].includes(role),
  canViewSettings:    (role) => ["md", "ceo"].includes(role),
  canExportData:      (role) => ["manager", "admin", "md", "ceo"].includes(role),
};
