import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabase";

// --- Icons (inline SVG, no emoji) ---
const EyeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const EyeOffIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

const LockIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

const MailIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
    <polyline points="22,6 12,13 2,6"/>
  </svg>
);

const AlertIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" y1="8" x2="12" y2="12"/>
    <line x1="12" y1="16" x2="12.01" y2="16"/>
  </svg>
);

const ShieldIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);

const CheckIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const XIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

const SpinnerIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 0.8s linear infinite" }}>
    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
  </svg>
);

// --- Security helpers ---
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;   // 10 minutes

function getAttemptData() {
  try {
    const raw = sessionStorage.getItem("_login_attempts");
    return raw ? JSON.parse(raw) : { count: 0, first: null, locked_until: null };
  } catch {
    return { count: 0, first: null, locked_until: null };
  }
}

function saveAttemptData(data) {
  sessionStorage.setItem("_login_attempts", JSON.stringify(data));
}

function isLockedOut() {
  const d = getAttemptData();
  if (d.locked_until && Date.now() < d.locked_until) return d.locked_until;
  // Reset if window expired
  if (d.first && Date.now() - d.first > ATTEMPT_WINDOW_MS) {
    saveAttemptData({ count: 0, first: null, locked_until: null });
    return false;
  }
  return false;
}

function recordFailedAttempt() {
  const d = getAttemptData();
  const now = Date.now();
  const count = (d.count || 0) + 1;
  const first = d.first || now;
  if (count >= MAX_ATTEMPTS) {
    saveAttemptData({ count, first, locked_until: now + LOCKOUT_DURATION_MS });
  } else {
    saveAttemptData({ count, first, locked_until: null });
  }
  return count;
}

function clearAttempts() {
  sessionStorage.removeItem("_login_attempts");
}

// Password strength checker
function checkPasswordStrength(pw) {
  const rules = [
    { label: "At least 8 characters", ok: pw.length >= 8 },
    { label: "Uppercase letter", ok: /[A-Z]/.test(pw) },
    { label: "Lowercase letter", ok: /[a-z]/.test(pw) },
    { label: "Number", ok: /[0-9]/.test(pw) },
    { label: "Special character", ok: /[^A-Za-z0-9]/.test(pw) },
  ];
  const score = rules.filter(r => r.ok).length;
  return { rules, score };
}

// Simple email validation
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// --- Main Component ---
export default function LoginPage() {
  const [mode, setMode] = useState("login"); // "login" | "forgot"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_ATTEMPTS);

  const [lockoutUntil, setLockoutUntil] = useState(null);
  const [lockoutCountdown, setLockoutCountdown] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [pwStrength, setPwStrength] = useState(null);

  const emailRef = useRef(null);

  // Focus email on mount
  useEffect(() => {
    emailRef.current?.focus();
  }, [mode]);

  // Check lockout on mount
  useEffect(() => {
    const lu = isLockedOut();
    if (lu) setLockoutUntil(lu);
  }, []);

  // Lockout countdown
  useEffect(() => {
    if (!lockoutUntil) return;
    const tick = () => {
      const remaining = Math.max(0, lockoutUntil - Date.now());
      setLockoutCountdown(Math.ceil(remaining / 1000));
      if (remaining <= 0) {
        setLockoutUntil(null);
        clearAttempts();
        setAttemptsLeft(MAX_ATTEMPTS);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockoutUntil]);

  // Real-time field validation
  useEffect(() => {
    if (!touched.email) return;
    setFieldErrors(prev => ({
      ...prev,
      email: email.trim() === ""
        ? "Email is required."
        : !validateEmail(email)
          ? "Enter a valid email address."
          : "",
    }));
  }, [email, touched.email]);

  useEffect(() => {
    if (!touched.password || mode !== "login") return;
    setFieldErrors(prev => ({
      ...prev,
      password: password.length === 0 ? "Password is required." : "",
    }));
    setPwStrength(null); // only show strength in a signup context
  }, [password, touched.password, mode]);

  function handleBlur(field) {
    setTouched(prev => ({ ...prev, [field]: true }));
  }

  function formatCountdown(secs) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setTouched({ email: true, password: true });

    // Lockout guard
    const lu = isLockedOut();
    if (lu) { setLockoutUntil(lu); return; }

    // Validate
    const emailErr = !email.trim() ? "Email is required."
      : !validateEmail(email) ? "Enter a valid email address." : "";
    const passErr = !password ? "Password is required." : "";
    setFieldErrors({ email: emailErr, password: passErr });
    if (emailErr || passErr) return;

    setLoading(true);
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (authErr) {
        const count = recordFailedAttempt();
        const remaining = MAX_ATTEMPTS - count;
        const newLu = isLockedOut();

        if (newLu) {
          setLockoutUntil(newLu);
          setError("Too many failed attempts. Your account is temporarily locked.");
        } else {
          setAttemptsLeft(remaining);
          setError(
            remaining <= 2
              ? `Incorrect email or password. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining before lockout.`
              : "Incorrect email or password. Please try again."
          );
        }
      } else {
        clearAttempts();
        // Navigation handled by parent App / route guard
      }
    } catch {
      setError("A network error occurred. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setTouched({ email: true });

    const emailErr = !email.trim() ? "Email is required."
      : !validateEmail(email) ? "Enter a valid email address." : "";
    setFieldErrors({ email: emailErr });
    if (emailErr) return;

    setLoading(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: window.location.origin + "/reset-password" }
      );
      if (resetErr) {
        setError("Could not send reset email. Please try again.");
      } else {
        setSuccess("If that email is registered, you'll receive a reset link shortly.");
      }
    } catch {
      setError("A network error occurred. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  function switchMode(newMode) {
    setMode(newMode);
    setError("");
    setSuccess("");
    setFieldErrors({});
    setTouched({});
    setPwStrength(null);
  }

  const isLocked = !!lockoutUntil && lockoutCountdown > 0;
  const canSubmit = !loading && !isLocked;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-5px); }
          40%, 80% { transform: translateX(5px); }
        }

        body {
          font-family: 'Inter', system-ui, sans-serif;
          background: #0f1117;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .login-root {
          width: 100%;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #0f1117;
          padding: 24px 16px;
        }

        .card {
          width: 100%;
          max-width: 420px;
          background: #16181f;
          border: 1px solid #2a2d3a;
          border-radius: 16px;
          padding: 40px 36px;
          animation: fadeIn 0.35s ease;
          box-shadow: 0 24px 60px rgba(0,0,0,0.5);
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 32px;
        }

        .brand-icon {
          width: 38px;
          height: 38px;
          background: linear-gradient(135deg, #4f6ef7 0%, #7c3aed 100%);
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          flex-shrink: 0;
        }

        .brand-name {
          font-size: 17px;
          font-weight: 700;
          color: #f0f0f5;
          letter-spacing: -0.3px;
        }

        .brand-sub {
          font-size: 11px;
          color: #5a5e72;
          font-weight: 500;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        .heading {
          font-size: 22px;
          font-weight: 700;
          color: #f0f0f5;
          margin-bottom: 6px;
          letter-spacing: -0.4px;
        }

        .subheading {
          font-size: 14px;
          color: #6b7082;
          margin-bottom: 28px;
          line-height: 1.5;
        }

        .form-group {
          margin-bottom: 18px;
        }

        label {
          display: block;
          font-size: 13px;
          font-weight: 500;
          color: #9da0b3;
          margin-bottom: 7px;
          letter-spacing: 0.1px;
        }

        .input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .input-icon {
          position: absolute;
          left: 13px;
          color: #4a4f63;
          pointer-events: none;
          display: flex;
          align-items: center;
        }

        input[type="email"],
        input[type="password"],
        input[type="text"] {
          width: 100%;
          padding: 11px 14px 11px 38px;
          background: #1e2030;
          border: 1.5px solid #2a2d3a;
          border-radius: 9px;
          color: #e8e9f0;
          font-size: 14px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
        }

        input:focus {
          border-color: #4f6ef7;
          background: #1c1e2e;
          box-shadow: 0 0 0 3px rgba(79,110,247,0.12);
        }

        input.error-field {
          border-color: #e05252 !important;
          box-shadow: 0 0 0 3px rgba(224,82,82,0.10) !important;
        }

        .toggle-pw {
          position: absolute;
          right: 12px;
          background: none;
          border: none;
          cursor: pointer;
          color: #4a4f63;
          padding: 4px;
          border-radius: 5px;
          display: flex;
          align-items: center;
          transition: color 0.15s;
        }

        .toggle-pw:hover { color: #9da0b3; }

        .field-error {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 12px;
          color: #e05252;
          margin-top: 6px;
        }

        .alert {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px 14px;
          border-radius: 9px;
          font-size: 13.5px;
          line-height: 1.5;
          margin-bottom: 20px;
        }

        .alert.alert-error {
          background: rgba(224,82,82,0.10);
          border: 1px solid rgba(224,82,82,0.25);
          color: #f08080;
          animation: shake 0.4s ease;
        }

        .alert.alert-success {
          background: rgba(52,199,89,0.10);
          border: 1px solid rgba(52,199,89,0.25);
          color: #5edb8a;
        }

        .alert.alert-warning {
          background: rgba(245,158,11,0.10);
          border: 1px solid rgba(245,158,11,0.25);
          color: #f6b94d;
        }

        .alert-icon { flex-shrink: 0; margin-top: 1px; }

        .lockout-timer {
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }

        .row-between {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 22px;
          gap: 8px;
        }

        .remember-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: #6b7082;
          cursor: pointer;
          user-select: none;
        }

        .remember-label input[type="checkbox"] {
          width: 15px;
          height: 15px;
          padding: 0;
          accent-color: #4f6ef7;
          cursor: pointer;
        }

        .forgot-link {
          font-size: 13px;
          color: #4f6ef7;
          text-decoration: none;
          background: none;
          border: none;
          cursor: pointer;
          font-family: inherit;
          padding: 0;
          transition: color 0.15s;
        }

        .forgot-link:hover { color: #7c9fff; text-decoration: underline; }

        .btn-primary {
          width: 100%;
          padding: 12px;
          background: linear-gradient(135deg, #4f6ef7 0%, #7c3aed 100%);
          color: #fff;
          border: none;
          border-radius: 9px;
          font-size: 14.5px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: opacity 0.15s, transform 0.1s;
          letter-spacing: 0.1px;
        }

        .btn-primary:hover:not(:disabled) { opacity: 0.92; transform: translateY(-1px); }
        .btn-primary:active:not(:disabled) { transform: translateY(0); }
        .btn-primary:disabled { opacity: 0.45; cursor: not-allowed; }

        .divider {
          height: 1px;
          background: #2a2d3a;
          margin: 24px 0;
        }

        .footer-text {
          text-align: center;
          font-size: 13px;
          color: #5a5e72;
        }

        .footer-link {
          color: #4f6ef7;
          background: none;
          border: none;
          cursor: pointer;
          font-family: inherit;
          font-size: 13px;
          padding: 0;
          transition: color 0.15s;
        }

        .footer-link:hover { color: #7c9fff; text-decoration: underline; }

        .security-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          justify-content: center;
          font-size: 11.5px;
          color: #3c4058;
          margin-top: 22px;
          letter-spacing: 0.2px;
        }

        .security-badge svg { color: #3c4058; }

        /* Attempts left meter */
        .attempts-meter {
          display: flex;
          gap: 4px;
          margin-top: 8px;
        }

        .attempt-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          transition: background 0.2s;
        }

        .attempt-dot.active { background: #e05252; }
        .attempt-dot.inactive { background: #2a2d3a; }

        @media (max-width: 460px) {
          .card { padding: 28px 20px; }
          .heading { font-size: 19px; }
        }
      `}</style>

      <div className="login-root">
        <div className="card">
          {/* Brand */}
          <div className="brand">
            <div className="brand-icon">
              <ShieldIcon />
            </div>
            <div>
              <div className="brand-name">GP CRM</div>
              <div className="brand-sub">Secure Portal</div>
            </div>
          </div>

          {/* Heading */}
          <h1 className="heading">
            {mode === "login" ? "Sign in to your account" : "Reset your password"}
          </h1>
          <p className="subheading">
            {mode === "login"
              ? "Enter your credentials to access the dashboard."
              : "Enter your email and we'll send a reset link."}
          </p>

          {/* Lockout alert */}
          {isLocked && (
            <div className="alert alert-warning">
              <span className="alert-icon"><LockIcon /></span>
              <span>
                Account temporarily locked. Try again in{" "}
                <span className="lockout-timer">{formatCountdown(lockoutCountdown)}</span>.
              </span>
            </div>
          )}

          {/* Error */}
          {!isLocked && error && (
            <div className="alert alert-error">
              <span className="alert-icon"><AlertIcon /></span>
              <span>{error}</span>
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="alert alert-success">
              <span className="alert-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              </span>
              <span>{success}</span>
            </div>
          )}

          {/* ---- LOGIN FORM ---- */}
          {mode === "login" && (
            <form onSubmit={handleLogin} noValidate autoComplete="on">
              {/* Email */}
              <div className="form-group">
                <label htmlFor="email">Email address</label>
                <div className="input-wrap">
                  <span className="input-icon"><MailIcon /></span>
                  <input
                    ref={emailRef}
                    id="email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    onBlur={() => handleBlur("email")}
                    placeholder="you@example.com"
                    className={fieldErrors.email ? "error-field" : ""}
                    disabled={isLocked}
                  />
                </div>
                {fieldErrors.email && touched.email && (
                  <div className="field-error"><AlertIcon /> {fieldErrors.email}</div>
                )}
              </div>

              {/* Password */}
              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div className="input-wrap">
                  <span className="input-icon"><LockIcon /></span>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    onBlur={() => handleBlur("password")}
                    placeholder="Enter your password"
                    className={fieldErrors.password ? "error-field" : ""}
                    disabled={isLocked}
                    style={{ paddingRight: "44px" }}
                  />
                  <button
                    type="button"
                    className="toggle-pw"
                    onClick={() => setShowPassword(v => !v)}
                    tabIndex={-1}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
                {fieldErrors.password && touched.password && (
                  <div className="field-error"><AlertIcon /> {fieldErrors.password}</div>
                )}
              </div>

              {/* Remember + Forgot */}
              <div className="row-between">
                <label className="remember-label">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={e => setRememberDevice(e.target.checked)}
                  />
                  Remember this device
                </label>
                <button type="button" className="forgot-link" onClick={() => switchMode("forgot")}>
                  Forgot password?
                </button>
              </div>

              {/* Failed attempts indicator */}
              {attemptsLeft < MAX_ATTEMPTS && !isLocked && (
                <div style={{ marginBottom: 16 }}>
                  <div className="attempts-meter">
                    {Array.from({ length: MAX_ATTEMPTS }).map((_, i) => (
                      <div
                        key={i}
                        className={`attempt-dot ${i < MAX_ATTEMPTS - attemptsLeft ? "active" : "inactive"}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              <button type="submit" className="btn-primary" disabled={!canSubmit}>
                {loading ? <><SpinnerIcon /> Signing in…</> : "Sign in"}
              </button>
            </form>
          )}

          {/* ---- FORGOT PASSWORD FORM ---- */}
          {mode === "forgot" && (
            <form onSubmit={handleForgot} noValidate autoComplete="on">
              <div className="form-group">
                <label htmlFor="email-reset">Email address</label>
                <div className="input-wrap">
                  <span className="input-icon"><MailIcon /></span>
                  <input
                    ref={emailRef}
                    id="email-reset"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    onBlur={() => handleBlur("email")}
                    placeholder="you@example.com"
                    className={fieldErrors.email ? "error-field" : ""}
                  />
                </div>
                {fieldErrors.email && touched.email && (
                  <div className="field-error"><AlertIcon /> {fieldErrors.email}</div>
                )}
              </div>

              <button type="submit" className="btn-primary" disabled={!canSubmit || !!success}>
                {loading ? <><SpinnerIcon /> Sending…</> : "Send reset link"}
              </button>
            </form>
          )}

          <div className="divider" />

          <p className="footer-text">
            {mode === "login" ? (
              <>Having trouble?{" "}
                <button className="footer-link" onClick={() => switchMode("forgot")}>
                  Reset your password
                </button>
              </>
            ) : (
              <>
                Remember it?{" "}
                <button className="footer-link" onClick={() => switchMode("login")}>
                  Back to sign in
                </button>
              </>
            )}
          </p>

          <div className="security-badge">
            <LockIcon />
            <span>256-bit encrypted · Session protected</span>
          </div>
        </div>
      </div>
    </>
  );
}