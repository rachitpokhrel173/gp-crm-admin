import { useState, useEffect } from "react";
import { supabase, getStaffProfile } from "./supabase";
import LoginPage from "./LoginPage";
import AdminCRM from "./AdminCRM";
import StudentPortal from "./StudentPortal";
import { C } from "./constants";

// App mounts once. Supabase auth state is the single source of truth —
// no sessionStorage, no localStorage session management here.

export default function App() {
  // `user` shape: { id, email, name, role, ...staffProfile }
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    // 1. Get the initial session (handles page refresh / existing session)
    supabase.auth.getSession().then(async ({ data: { session }, error }) => {
      if (error) {
        console.error("Session error:", error);
        setLoading(false);
        return;
      }
      if (session?.user) {
        await loadUserProfile(session.user);
      }
      setLoading(false);
    });

    // 2. Subscribe to all future auth state changes (login / logout / token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === "SIGNED_IN" && session?.user) {
          await loadUserProfile(session.user);
        } else if (event === "SIGNED_OUT") {
          setUser(null);
        } else if (event === "TOKEN_REFRESHED" && session?.user) {
          // Token refreshed silently — no profile reload needed
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  async function loadUserProfile(authUser) {
    try {
      // Load the staff_profiles row linked to this auth user
      const profile = await getStaffProfile(authUser.id);
      setUser({
        id: authUser.id,
        email: authUser.email,
        name: profile.name,
        role: profile.role,
        phone: profile.phone,
        profileId: profile.id,
        // Students have a linked applicant_id; staff do not
        applicant_id: profile.applicant_id || null,
      });
      setAuthError(null);
    } catch (err) {
      console.error("Failed to load staff profile:", err);
      setAuthError(
        "Your account exists but no staff profile was found. " +
        "Please contact your administrator to complete your setup."
      );
      // Sign out so they don't land in a broken state
      await supabase.auth.signOut();
    }
  }

  function handleLogout() {
    supabase.auth.signOut();
    // onAuthStateChange will fire SIGNED_OUT and clear state
  }

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh", display: "flex", alignItems: "center",
        justifyContent: "center", background: `linear-gradient(135deg, ${C.navyDark} 0%, ${C.navyLight} 100%)`,
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      }}>
        <div style={{ textAlign: "center", color: "#fff" }}>
          <div style={{ fontSize: "24px", fontWeight: "800", marginBottom: "8px" }}>
            Global <span style={{ color: C.gold }}>Pathway</span> CRM
          </div>
          <div style={{ fontSize: "14px", color: "rgba(255,255,255,0.5)" }}>Loading…</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage authError={authError} onClearError={() => setAuthError(null)} />;
  }

  if (user.role === "student") {
    return <StudentPortal user={user} onLogout={handleLogout} />;
  }

  return <AdminCRM user={user} onLogout={handleLogout} />;
}