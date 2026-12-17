import { useState } from "react";
import type { AuthUser } from "../types/lde";
import * as api from "../api/client";
import { BrandEmblem } from "../components/icons/ArchIcons";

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
  const [role, setRole] = useState<"analyst" | "decision_maker">("analyst");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user =
        mode === "login"
          ? await api.loginUser(email, password)
          : await api.registerUser({ email, fullName, password, role });
      onAuthenticated(user);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Authentication failed"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, demoPass: string) => {
    setBusy(true);
    setError(null);
    try {
      const user = await api.loginUser(demoEmail, demoPass);
      onAuthenticated(user);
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
      <div style={{ width: "100%", maxWidth: "820px", display: "grid", gap: "18px" }}>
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
                Architectural Digital Twin · Role-Based Access
              </div>
              <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>
                Life Disruption Engine
              </h1>
            </div>
          </div>
          <span className="lde-sim-pill">HYPOTHETICAL SIMULATION PLATFORM</span>
        </div>

        {error && <div className="lde-error-banner">{error}</div>}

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
              <label className="lde-form-label" htmlFor="auth-pass">
                Password
              </label>
              <input
                id="auth-pass"
                type="password"
                className="lde-input"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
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
                  <option value="decision_maker">Decision Maker (Read-Only)</option>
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
              Explore how SRS Section 2 permissions apply across each role with
              one click:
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
                    <span style={{ color: "var(--text-ivory)", fontWeight: 600 }}>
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
      </div>
    </div>
  );
}
