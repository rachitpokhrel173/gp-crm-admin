import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || SUPABASE_URL.includes("YOUR_PROJECT")) {
  console.error(
    "[GP CRM] Missing Supabase config.\n" +
    "Create a .env file with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.\n" +
    "See .env.example for reference."
  );
}

// Single shared client — import `supabase` directly wherever you need it
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // Supabase manages session in localStorage automatically via its own key
    // (sb-<ref>-auth-token). We do NOT store session data ourselves anywhere.
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

// ─── AUTH ─────────────────────────────────────────────────────────────────────

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data; // { user, session }
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

// ─── STAFF PROFILES ───────────────────────────────────────────────────────────
// Staff profiles live in public.staff_profiles (linked to auth.users via user_id)

export async function getStaffProfile(userId) {
  const { data, error } = await supabase
    .from("staff_profiles")
    .select("*")
    .eq("user_id", userId)
    .single();
  if (error) throw error;
  return data; // { id, user_id, name, role, email, phone, ... }
}

// ─── APPLICANTS ───────────────────────────────────────────────────────────────

export async function fetchApplicants() {
  const { data, error } = await supabase
    .from("applicants")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function insertApplicant(record) {
  const { data, error } = await supabase
    .from("applicants")
    .insert(record)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateApplicant(id, updates) {
  const { data, error } = await supabase
    .from("applicants")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteApplicant(id) {
  const { error } = await supabase.from("applicants").delete().eq("id", id);
  if (error) throw error;
}

// ─── STAFF (for display) ──────────────────────────────────────────────────────

export async function fetchStaffProfiles() {
  const { data, error } = await supabase
    .from("staff_profiles")
    .select("*")
    .order("name");
  if (error) throw error;
  return data;
}

export async function insertStaffProfile(record) {
  const { data, error } = await supabase
    .from("staff_profiles")
    .insert(record)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateStaffProfile(id, updates) {
  const { data, error } = await supabase
    .from("staff_profiles")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ─── PAYMENTS ─────────────────────────────────────────────────────────────────

export async function fetchPayments() {
  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .order("date", { ascending: false });
  if (error) throw error;
  return data;
}

export async function insertPayment(record) {
  const { data, error } = await supabase
    .from("payments")
    .insert(record)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePayment(id, updates) {
  const { data, error } = await supabase
    .from("payments")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ─── TASKS ────────────────────────────────────────────────────────────────────

export async function fetchTasks() {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .order("due_date", { ascending: true });
  if (error) throw error;
  return data;
}

export async function insertTask(record) {
  const { data, error } = await supabase
    .from("tasks")
    .insert(record)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateTask(id, updates) {
  const { data, error } = await supabase
    .from("tasks")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteTask(id) {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw error;
}

// ─── APPOINTMENTS ─────────────────────────────────────────────────────────────

export async function fetchAppointments() {
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .order("date", { ascending: true });
  if (error) throw error;
  return data;
}

export async function insertAppointment(record) {
  const { data, error } = await supabase
    .from("appointments")
    .insert(record)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateAppointment(id, updates) {
  const { data, error } = await supabase
    .from("appointments")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAppointment(id) {
  const { error } = await supabase.from("appointments").delete().eq("id", id);
  if (error) throw error;
}

// ─── VISITORS ─────────────────────────────────────────────────────────────────

export async function fetchVisitors() {
  const { data, error } = await supabase
    .from("visitors")
    .select("*")
    .order("visited_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function insertVisitor(record) {
  const { data, error } = await supabase
    .from("visitors")
    .insert(record)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ─── DASHBOARD STATS (computed from real tables) ──────────────────────────────

export async function fetchDashboardStats() {
  const [
    { count: totalApplicants },
    { count: activeStudents },
    { count: abroad },
    { count: appointmentsToday },
    { count: pendingTasks },
  ] = await Promise.all([
    supabase.from("applicants").select("*", { count: "exact", head: true }),
    supabase.from("applicants").select("*", { count: "exact", head: true }).in("stage", ["class", "counseling", "documentation", "applied", "visa"]),
    supabase.from("applicants").select("*", { count: "exact", head: true }).eq("stage", "abroad"),
    supabase.from("appointments").select("*", { count: "exact", head: true }).eq("date", new Date().toISOString().split("T")[0]),
    supabase.from("tasks").select("*", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const { data: payments } = await supabase
    .from("payments")
    .select("amount, date, status")
    .eq("status", "paid");

  const now = new Date();
  const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const revenueMonth = (payments || [])
    .filter(p => p.date && p.date.startsWith(monthStr))
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const { count: visaApprovedMonth } = await supabase
    .from("applicants")
    .select("*", { count: "exact", head: true })
    .eq("visa_status", "approved")
    .gte("updated_at", `${monthStr}-01`);

  return {
    total_applicants: totalApplicants || 0,
    active_students: activeStudents || 0,
    abroad: abroad || 0,
    appointments_today: appointmentsToday || 0,
    pending_tasks: pendingTasks || 0,
    revenue_month: revenueMonth,
    visa_approved_month: visaApprovedMonth || 0,
  };
}

export async function fetchStageCounts() {
  const { data, error } = await supabase
    .from("applicants")
    .select("stage");
  if (error) throw error;
  const counts = {};
  (data || []).forEach(row => {
    counts[row.stage] = (counts[row.stage] || 0) + 1;
  });
  return counts;
}

export async function fetchCountryCounts() {
  const { data, error } = await supabase
    .from("applicants")
    .select("country");
  if (error) throw error;
  const counts = {};
  (data || []).forEach(row => {
    counts[row.country] = (counts[row.country] || 0) + 1;
  });
  return counts;
}