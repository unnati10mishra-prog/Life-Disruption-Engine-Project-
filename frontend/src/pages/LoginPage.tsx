import { useMemo, useState } from "react";
import type { AuthUser } from "../types/lde";
import * as api from "../api/client";
import { BrandEmblem } from "../components/icons/ArchIcons";
import { evaluatePasswordStrength } from "../utils/passwordStrength";

interface LoginPageProps {
  onAuthenticated: (user: AuthUser) => void;
}

const DEMO_ACCOUNTS: {
  email: string;
  password: string;
  label: string;
  desc: string;
}[] = [
  {
    email: "admin@lde.local",
    password: "Admin@123",
    label: "Environment Admin",
    desc: "Full CRUD, 3D layout edits, simulations & role management",
  },
  {
    email: "analyst@lde.local",
    password: "Analyst@123",
    label: "Analyst / Researcher",
    desc: "Configure disruptions, run cascades, test interventions",
  },
  {
    email: "decision@lde.local",
    password: "Decision@123",
    label: "Decision Maker",
    desc: "Inspect 3D twin, impact scores, comparisons & reports (read-only)",
  },
];

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"analyst" | "decision_maker">("analyst");

  // 2-step TOTP MFA challenge state
  const [mfaChallengeToken, setMfaChallengeToken] = useState<string | null>(
    null
  );
  const [mfaEmail, setMfaEmail] = useState<string>("");
  const [mfaCode, setMfaCode] = useState<string>("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(
    () => evaluatePasswordStrength(password),
    [password]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "register") {
        const user = await api.registerUser({
          email,
          fullName,
          password,
          role,
        });
        onAuthenticated(user);
      } else {
        const outcome = await api.loginUser(email, password);
        if (outcome.kind === "mfa_required") {
          setMfaChallengeToken(outcome.challengeToken);
          setMfaEmail(outcome.user.email);
          setMfaCode("");
        } else {
          onAuthenticated(outcome.user);
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallengeToken) return;
    setBusy(true);
    setError(null);
    try {
      const user = await api.verifyMfaLogin(mfaChallengeToken, mfaCode);
      onAuthenticated(user);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "MFA verification failed"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, demoPass: string) => {
    setBusy(true);
    setError(null);
    try {
      const outcome = await api.loginUser(demoEmail, demoPass);
      if (outcome.kind === "mfa_required") {
        setMfaChallengeToken(outcome.challengeToken);
        setMfaEmail(outcome.user.email);
        setMfaCode("");
      } else {
        onAuthenticated(outcome.user);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="lde-page-wide"
      style={{
        display: "grid",
        placeItems: "center",
        minHeight: "100vh",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "850px",
          display: "grid",
          gap: "18px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid var(--border-strong)",
            paddingBottom: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <BrandEmblem />
            <div>
              <div className="lde-page-eyebrow" style={{ marginBottom: "2px" }}>
                Architectural Digital Twin · Role-Based Access & MFA
              </div>
              <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>
                Life Disruption Engine
              </h1>
            </div>
          </div>
          <span className="lde-sim-pill">HYPOTHETICAL SIMULATION PLATFORM</span>
        </div>

        {error && <div className="lde-error-banner">{error}</div>}

        {mfaChallengeToken ? (
          <form
            className="lde-panel-box"
            style={{ maxWidth: "460px", margin: "0 auto", width: "100%" }}
            onSubmit={handleVerifyMfa}
          >
            <div className="lde-page-eyebrow">Step 2 · Multi-Factor Verification</div>
            <h2 style={{ margin: "0 0 8px 0", fontSize: "17px", fontWeight: 600 }}>
              Authenticator Code Required
            </h2>
            <p
              style={{
                fontSize: "12px",
                color: "var(--text-warm-grey)",
                margin: "0 0 14px 0",
                lineHeight: 1.5,
              }}
            >
              Enter the 6-digit TOTP verification code from your authenticator
              app for <strong>{mfaEmail}</strong>.
            </p>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="mfa-code-input">
                6-Digit Authenticator Code
              </label>
              <input
                id="mfa-code-input"
                className="lde-input"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                placeholder="123456"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "16px",
                  letterSpacing: "0.24em",
                  textAlign: "center",
                }}
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
              <button
                type="submit"
                className="lde-btn"
                disabled={busy}
                style={{ flex: 1 }}
              >
                {busy ? "Verifying..." : "Verify & Sign In"}
              </button>
              <button
                type="button"
                className="lde-btn-ghost"
                onClick={() => {
                  setMfaChallengeToken(null);
                  setMfaCode("");
                  setError(null);
                }}
              >
                Back
              </button>
            </div>
          </form>
        ) : (
          <div className="lde-grid-2">
            <form className="lde-panel-box" onSubmit={handleSubmit}>
              <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
                <button
                  type="button"
                  className={`lde-btn-ghost ${mode === "login" ? "is-active" : ""}`}
                  onClick={() => setMode("login")}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`lde-btn-ghost ${mode === "register" ? "is-active" : ""}`}
                  onClick={() => setMode("register")}
                >
                  Create Account
                </button>
              </div>

              {mode === "register" && (
                <div className="lde-form-row">
                  <label className="lde-form-label" htmlFor="auth-name">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    className="lde-input"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
              )}

              <div className="lde-form-row">
                <label className="lde-form-label" htmlFor="auth-email">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  className="lde-input"
                  required
                  placeholder="analyst@lde.local"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="lde-form-row">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <label className="lde-form-label" htmlFor="auth-pass">
                    Password
                  </label>
                  <button
                    type="button"
                    className="lde-btn-ghost"
                    style={{ fontSize: "10px", padding: "2px 6px" }}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <input
                  id="auth-pass"
                  type={showPassword ? "text" : "password"}
                  className="lde-input"
                  required
                  minLength={mode === "register" ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                {/* Live Password Strength Meter */}
                <div style={{ marginTop: "6px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "10.5px",
                      fontFamily: "var(--font-mono)",
                      marginBottom: "4px",
                    }}
                  >
                    <span style={{ color: "var(--text-stone-grey)" }}>
                      PASSWORD STRENGTH
                    </span>
                    <span style={{ color: strength.color }}>
                      {strength.label.toUpperCase()}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: "4px",
                    }}
                  >
                    {[1, 2, 3, 4].map((seg) => (
                      <div
                        key={seg}
                        style={{
                          height: "4px",
                          borderRadius: "2px",
                          backgroundColor:
                            strength.score >= seg
                              ? strength.color
                              : "var(--bg-obsidian)",
                          border: "1px solid var(--border-subtle)",
                          transition: "background-color 140ms ease",
                        }}
                      />
                    ))}
                  </div>

                  {password.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "8px",
                        marginTop: "6px",
                        fontSize: "10px",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      <CriteriaBadge ok={strength.checks.minLength} label="8+ chars" />
                      <CriteriaBadge ok={strength.checks.hasUpper} label="A-Z" />
                      <CriteriaBadge ok={strength.checks.hasLower} label="a-z" />
                      <CriteriaBadge ok={strength.checks.hasNumber} label="0-9" />
                      <CriteriaBadge ok={strength.checks.hasSymbol} label="Symbol" />
                    </div>
                  )}
                </div>
              </div>

              {mode === "register" && (
                <div className="lde-form-row">
                  <label className="lde-form-label" htmlFor="auth-role">
                    Role
                  </label>
                  <select
                    id="auth-role"
                    className="lde-input"
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value as "analyst" | "decision_maker")
                    }
                  >
                    <option value="analyst">Analyst / Researcher</option>
                    <option value="decision_maker">
                      Decision Maker (Read-Only)
                    </option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="lde-btn"
                disabled={busy}
                style={{ width: "100%", marginTop: "6px" }}
              >
                {busy
                  ? "Authenticating..."
                  : mode === "login"
                    ? "Sign In to Command Centre"
                    : "Register & Sign In"}
              </button>
            </form>

            <div className="lde-panel-box">
              <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
                Quick Local Demo Roles
              </h2>
              <p
                style={{
                  fontSize: "11.5px",
                  color: "var(--text-stone-grey)",
                  margin: "0 0 12px 0",
                  lineHeight: 1.5,
                }}
              >
                Sign in with one click (and optionally enable TOTP MFA from the
                top bar once signed in):
              </p>

              <div style={{ display: "grid", gap: "8px" }}>
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    className="lde-btn-ghost"
                    disabled={busy}
                    style={{
                      flexDirection: "column",
                      alignItems: "flex-start",
                      padding: "10px 12px",
                      backgroundColor: "var(--bg-obsidian)",
                      textAlign: "left",
                    }}
                    onClick={() => handleDemoLogin(acc.email, acc.password)}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        width: "100%",
                      }}
                    >
                      <span
                        style={{ color: "var(--text-ivory)", fontWeight: 600 }}
                      >
                        {acc.label}
                      </span>
                      <span
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "10px",
                          color: "var(--accent-brass)",
                        }}
                      >
                        {acc.email}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: "11px",
                        color: "var(--text-stone-grey)",
                        marginTop: "3px",
                      }}
                    >
                      {acc.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CriteriaBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      style={{
        color: ok ? "var(--status-recovered)" : "var(--text-stone-grey)",
      }}
    >
      {ok ? "✓" : "○"} {label}
    </span>
  );
}
