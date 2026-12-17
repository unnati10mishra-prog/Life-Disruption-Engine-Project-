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
          <div className="lde-page-eyebrow">
            Architectural Digital Twin · Decision-Support Platform
          </div>
          <h1 style={{ margin: 0, fontSize: "21px", fontWeight: 600 }}>
            Life Disruption Engine — Command Overview
          </h1>
          <p
            style={{
              margin: "5px 0 0 0",
              fontSize: "12.5px",
              color: "var(--text-warm-grey)",
            }}
          >
            Model interconnected infrastructure, simulate transparent cascading
            disruptions, and evaluate mitigation interventions.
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
            Open 3D Twin Workspace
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
            label="Domain Archetype"
            value={activeEnvironment.environmentType.replace("_", " ").toUpperCase()}
          />
          <StatCard
            label="Persisted Assets"
            value={`${componentCount} components`}
          />
          <StatCard
            label="Network Edges"
            value={`${dependencyCount} dependencies`}
          />
        </div>
      )}

      <div className="lde-panel-box">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "12px",
          }}
        >
          <h2 className="lde-panel-title">
            Modeled Environments ({environments.length})
          </h2>
          <button
            type="button"
            className="lde-btn-ghost"
            onClick={() => onNavigate("disruption")}
          >
            Configure Disruption Scenario →
          </button>
        </div>

        <table className="lde-table">
          <thead>
            <tr>
              <th>Environment</th>
              <th>Type</th>
              <th>Classification</th>
              <th>Assets</th>
              <th>Links</th>
              <th>Action</th>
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
                <td
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "10.5px",
                    color: "var(--accent-brass)",
                  }}
                >
                  {env.isSyntheticSample ? "SYNTHETIC SAMPLE" : "CUSTOM"}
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
                    Launch Twin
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
    <div className="lde-kpi-card">
      <div
        style={{
          fontSize: "10px",
          color: "var(--text-stone-grey)",
          textTransform: "uppercase",
          letterSpacing: "0.07em",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: "14px",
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
