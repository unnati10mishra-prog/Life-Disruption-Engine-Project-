import type { AuthUser, EnvironmentSummary, ScreenId } from "../../types/lde";
import { BrandEmblem } from "../icons/ArchIcons";

interface TopBarProps {
  currentUser: AuthUser;
  onLogout: () => void;
  onOpenMfaModal: () => void;
  environments: EnvironmentSummary[];
  activeEnvironmentId: string | null;
  onSelectEnvironment: (envId: string) => void;
  activeScreen: ScreenId;
  onSelectScreen: (screen: ScreenId) => void;
  backendHealthy: boolean | null;
}

const NAV_ITEMS: { id: ScreenId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "workspace", label: "3D Twin" },
  { id: "environments", label: "Environments" },
  { id: "infrastructure", label: "Assets" },
  { id: "dependencies", label: "Network" },
  { id: "disruption", label: "Disruption" },
  { id: "simulation", label: "Cascade" },
  { id: "impact", label: "Impact" },
  { id: "comparison", label: "Compare" },
  { id: "history", label: "History" },
];

export function TopBar({
  currentUser,
  onLogout,
  onOpenMfaModal,
  environments,
  activeEnvironmentId,
  onSelectEnvironment,
  activeScreen,
  onSelectScreen,
  backendHealthy,
}: TopBarProps) {
  const roleLabel =
    currentUser.role === "admin"
      ? "ADMIN"
      : currentUser.role === "analyst"
        ? "ANALYST"
        : "DECISION MAKER";

  return (
    <header className="lde-topbar">
      <div className="lde-brand">
        <BrandEmblem />
        <span className="lde-brand-title">LDE</span>
        <select
          aria-label="Active environment"
          className="lde-select-compact"
          value={activeEnvironmentId ?? ""}
          onChange={(e) => onSelectEnvironment(e.target.value)}
        >
          {environments.length === 0 ? (
            <option value="">No environments</option>
          ) : (
            environments.map((env) => (
              <option key={env.id} value={env.id}>
                {env.name}
              </option>
            ))
          )}
        </select>
      </div>

      <nav className="lde-nav-tabs" aria-label="Primary sections">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`lde-nav-tab ${activeScreen === item.id ? "is-active" : ""}`}
            onClick={() => onSelectScreen(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="lde-topbar-meta">
        <span className="lde-sim-pill" title={currentUser.email}>
          {roleLabel}
        </span>
        <button
          type="button"
          className="lde-btn-ghost"
          style={{
            padding: "4px 8px",
            fontSize: "10.5px",
            fontFamily: "var(--font-mono)",
            borderColor: currentUser.mfaEnabled
              ? "var(--status-recovered)"
              : "var(--border-subtle)",
            color: currentUser.mfaEnabled
              ? "var(--status-recovered)"
              : "var(--text-warm-grey)",
          }}
          onClick={onOpenMfaModal}
          title="Configure Two-Factor Authentication (TOTP MFA)"
        >
          MFA: {currentUser.mfaEnabled ? "ON" : "OFF"}
        </button>
        <span className="lde-health-badge" title="FastAPI backend status">
          <span
            className={`status-dot ${
              backendHealthy === true
                ? "status-recovered"
                : backendHealthy === false
                  ? "status-warning"
                  : "status-normal"
            }`}
          />
          {backendHealthy === true ? "ONLINE" : "OFFLINE"}
        </span>
        <button
          type="button"
          className="lde-btn-ghost"
          style={{ padding: "4px 8px", fontSize: "10.5px" }}
          onClick={onLogout}
        >
          Sign Out
        </button>
      </div>
    </header>
  );
}
