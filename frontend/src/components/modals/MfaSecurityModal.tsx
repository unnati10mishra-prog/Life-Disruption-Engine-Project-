import { useState } from "react";
import type { AuthUser, MfaSetupPayload } from "../../types/lde";
import * as api from "../../api/client";

interface MfaSecurityModalProps {
  currentUser: AuthUser;
  onUserUpdated: (user: AuthUser) => void;
  onClose: () => void;
}

export function MfaSecurityModal({
  currentUser,
  onUserUpdated,
  onClose,
}: MfaSecurityModalProps) {
  const [setupPayload, setSetupPayload] = useState<MfaSetupPayload | null>(
    null
  );
  const [totpCode, setTotpCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStartSetup = async () => {
    setBusy(true);
    setError(null);
    try {
      const payload = await api.setupMfa();
      setSetupPayload(payload);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "MFA setup failed");
    } finally {
      setBusy(false);
    }
  };

  const handleEnableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const updated = await api.enableMfa(totpCode);
      onUserUpdated(updated);
      setSetupPayload(null);
      setTotpCode("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to enable MFA");
    } finally {
      setBusy(false);
    }
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const updated = await api.disableMfa(disablePassword);
      onUserUpdated(updated);
      setDisablePassword("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to disable MFA");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(10, 12, 15, 0.78)",
        backdropFilter: "blur(6px)",
        display: "grid",
        placeItems: "center",
        zIndex: 50,
        padding: "20px",
      }}
    >
      <div
        className="lde-panel-box"
        style={{ width: "100%", maxWidth: "480px", borderColor: "var(--border-strong)" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "12px",
          }}
        >
          <div>
            <div className="lde-page-eyebrow">Account Security</div>
            <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 600 }}>
              Multi-Factor Authentication (TOTP)
            </h2>
          </div>
          <button type="button" className="lde-btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "var(--bg-obsidian)",
            border: "1px solid var(--border-subtle)",
            padding: "9px 12px",
            marginBottom: "14px",
            fontSize: "12px",
          }}
        >
          <span>{currentUser.email}</span>
          <span className="lde-status-pill">
            <span
              className={`status-dot ${
                currentUser.mfaEnabled ? "status-recovered" : "status-normal"
              }`}
            />
            {currentUser.mfaEnabled ? "MFA ACTIVE" : "MFA OFF"}
          </span>
        </div>

        {error && (
          <div className="lde-error-banner" style={{ marginBottom: "12px" }}>
            {error}
          </div>
        )}

        {currentUser.mfaEnabled ? (
          <form onSubmit={handleDisableMfa}>
            <p
              style={{
                fontSize: "12px",
                color: "var(--text-warm-grey)",
                marginTop: 0,
                lineHeight: 1.5,
              }}
            >
              TOTP Multi-Factor Authentication is protecting your account. Every
              sign-in requires a 6-digit code from your authenticator app.
            </p>
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="mfa-dis-pass">
                Confirm Password to Disable MFA
              </label>
              <input
                id="mfa-dis-pass"
                type="password"
                className="lde-input"
                required
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
              />
            </div>
            <button type="submit" className="lde-btn-danger" disabled={busy}>
              {busy ? "Disabling..." : "Disable MFA"}
            </button>
          </form>
        ) : setupPayload ? (
          <form onSubmit={handleEnableMfa}>
            <p
              style={{
                fontSize: "12px",
                color: "var(--text-warm-grey)",
                marginTop: 0,
                lineHeight: 1.5,
              }}
            >
              Scan this QR code with Google Authenticator, Microsoft
              Authenticator, or any TOTP app—or enter the setup key manually:
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                backgroundColor: "#ffffff",
                padding: "12px",
                borderRadius: "var(--radius-sharp)",
                marginBottom: "10px",
              }}
            >
              <img
                src={setupPayload.qrSvgDataUri}
                alt="TOTP MFA QR Code"
                style={{ width: "160px", height: "160px" }}
              />
            </div>

            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                backgroundColor: "var(--bg-obsidian)",
                border: "1px solid var(--border-subtle)",
                padding: "7px 10px",
                marginBottom: "12px",
                wordBreak: "break-all",
              }}
            >
              <span style={{ color: "var(--text-stone-grey)" }}>SETUP KEY: </span>
              <span style={{ color: "var(--accent-brass)" }}>
                {setupPayload.secret}
              </span>
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="mfa-enable-code">
                Enter 6-Digit Code from App to Confirm
              </label>
              <input
                id="mfa-enable-code"
                className="lde-input"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder="123456"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="lde-btn"
              disabled={busy}
              style={{ width: "100%" }}
            >
              {busy ? "Verifying..." : "Activate MFA"}
            </button>
          </form>
        ) : (
          <div>
            <p
              style={{
                fontSize: "12px",
                color: "var(--text-warm-grey)",
                marginTop: 0,
                lineHeight: 1.55,
              }}
            >
              Protect your account with standard RFC 6238 Time-based One-Time
              Passwords (works offline with Google Authenticator, Microsoft
              Authenticator, or 1Password).
            </p>
            <button
              type="button"
              className="lde-btn"
              disabled={busy}
              onClick={handleStartSetup}
            >
              {busy ? "Generating QR..." : "Generate Authenticator QR Code"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
