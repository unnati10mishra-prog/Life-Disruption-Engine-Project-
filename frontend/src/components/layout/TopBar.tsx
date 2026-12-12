import type { EnvironmentSummary, ScreenId } from "../../types/lde";

interface TopBarProps {
  environments: EnvironmentSummary[];
  activeEnvironmentId: string | null;
  onSelectEnvironment: (envId: string) => void;
  activeScreen: ScreenId;
  onSelectScreen: (screen: ScreenId) => void;
  backendHealthy: boolean | null;
}

const NAV_ITEMS: { id: ScreenId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "workspace", label: "3D Workspace" },
  { id: "environments", label: "Environments" },
  { id: "infrastructure", label: "Infrastructure" },
  { id: "dependencies", label: "Dependencies" },
  { id: "disruption", label: "Disruption" },
  { id: "simulation", label: "Simulation" },
  { id: "impact", label: "Impact" },
  { id: "comparison", label: "Compare" },
  { id: "history", label: "History" },
];

export function TopBar({
  environments,
  activeEnvironmentId,
  onSelectEnvironment,
  activeScreen,
  onSelectScreen,
  backendHealthy,
}: TopBarProps) {
  return (
    <header className="lde-topbar">
      <div className="lde-brand">
        <span className="lde-brand-mark" aria-hidden="true" />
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
        <span className="lde-sim-pill">
          HYPOTHETICAL SIMULATION — SYNTHETIC DATA
        </span>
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
          {backendHealthy === true
            ? "API OK"
            : backendHealthy === false
              ? "API OFFLINE"
              : "API..."}
        </span>
      </div>
    </header>
  );
}
