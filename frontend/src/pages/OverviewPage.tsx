import type { EnvironmentSummary, ScreenId } from "../types/lde";

interface OverviewPageProps {
  environments: EnvironmentSummary[];
  activeEnvironment: EnvironmentSummary | null;
  componentCount: number;
  dependencyCount: number;
  onSelectEnvironment: (id: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

export function OverviewPage({
  environments,
  activeEnvironment,
  componentCount,
  dependencyCount,
  onSelectEnvironment,
  onNavigate,
}: OverviewPageProps) {
  return (
    <div className="lde-page-wide">
      <div className="lde-page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: "19px", fontWeight: 600 }}>
            Life Disruption Engine — Environment Overview
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12.5px",
              color: "var(--text-warm-grey)",
            }}
          >
            Multi-environment architectural digital twin for modeling
            infrastructure dependencies and hypothetical cascading disruptions.
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            className="lde-btn-ghost"
            onClick={() => onNavigate("environments")}
          >
            Manage Environments
          </button>
          <button
            type="button"
            className="lde-btn"
            onClick={() => onNavigate("workspace")}
          >
            Open 3D Workspace
          </button>
        </div>
      </div>

      {activeEnvironment && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: "12px",
          }}
        >
          <StatCard label="Active Environment" value={activeEnvironment.name} />
          <StatCard
            label="Environment Type"
            value={activeEnvironment.environmentType.replace("_", " ")}
          />
          <StatCard
            label="Infrastructure Assets"
            value={`${componentCount} persisted`}
          />
          <StatCard
            label="Dependency Links"
            value={`${dependencyCount} directed`}
          />
        </div>
      )}

      <div className="lde-panel-box">
        <h2
          className="lde-panel-title"
          style={{ marginBottom: "12px" }}
        >
          Available Environments ({environments.length})
        </h2>

        <table className="lde-table">
          <thead>
            <tr>
              <th>Environment</th>
              <th>Type</th>
              <th>Data Label</th>
              <th>Assets</th>
              <th>Links</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {environments.map((env) => (
              <tr key={env.id}>
                <td>
                  <div style={{ fontWeight: 500 }}>{env.name}</div>
                  <div
                    style={{
                      fontSize: "11px",
                      color: "var(--text-stone-grey)",
                      marginTop: "2px",
                    }}
                  >
                    {env.description || "No description provided."}
                  </div>
                </td>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                  {env.environmentType}
                </td>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                  {env.isSyntheticSample ? "SYNTHETIC / HYPOTHETICAL" : "CUSTOM"}
                </td>
                <td style={{ fontFamily: "var(--font-mono)" }}>
                  {env.componentCount ?? 0}
                </td>
                <td style={{ fontFamily: "var(--font-mono)" }}>
                  {env.dependencyCount ?? 0}
                </td>
                <td>
                  <button
                    type="button"
                    className="lde-btn"
                    onClick={() => {
                      onSelectEnvironment(env.id);
                      onNavigate("workspace");
                    }}
                  >
                    Open Twin
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="lde-panel-box" style={{ padding: "12px 14px" }}>
      <div
        style={{
          fontSize: "10px",
          color: "var(--text-stone-grey)",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: "13.5px",
          fontFamily: "var(--font-mono)",
          color: "var(--text-ivory)",
          marginTop: "6px",
        }}
      >
        {value}
      </div>
    </div>
  );
}
