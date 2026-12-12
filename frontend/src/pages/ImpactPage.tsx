import type { ScreenId, SimulationResult } from "../types/lde";

interface ImpactPageProps {
  simulation: SimulationResult | null;
  onNavigate: (screen: ScreenId) => void;
}

export function ImpactPage({ simulation, onNavigate }: ImpactPageProps) {
  if (!simulation) {
    return (
      <div className="lde-page-wide">
        <div className="lde-panel-box" style={{ maxWidth: "680px" }}>
          <h1 style={{ margin: "0 0 8px 0", fontSize: "18px" }}>
            Impact Analysis (FR-06)
          </h1>
          <p
            style={{
              margin: "0 0 16px 0",
              fontSize: "13px",
              color: "var(--text-warm-grey)",
            }}
          >
            Run a hypothetical disruption first to inspect direct/indirect
            affected counts and traceable impact calculations.
          </p>
          <button
            type="button"
            className="lde-btn"
            onClick={() => onNavigate("disruption")}
          >
            Configure Disruption
          </button>
        </div>
      </div>
    );
  }

  const s = simulation.impactSummary;

  return (
    <div className="lde-page-wide">
      <div className="lde-page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 600 }}>
            Impact Analysis — {simulation.scenarioName}
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12px",
              color: "var(--text-warm-grey)",
            }}
          >
            Rule engine {simulation.ruleVersion} · {simulation.disclaimer}
          </p>
        </div>

        <button
          type="button"
          className="lde-btn"
          onClick={() => onNavigate("workspace")}
        >
          Return to 3D Workspace
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "12px",
        }}
      >
        <MetricCard
          label="Overall Impact Score"
          value={`${s.overallImpactScore.toFixed(1)}% (${s.severityBand})`}
        />
        <MetricCard
          label="Total Affected"
          value={`${s.totalAffectedCount} / ${s.totalComponents}`}
          sub={`Initial ${s.initiallyDisruptedCount} · Direct ${s.directlyAffectedCount} · Indirect ${s.indirectlyAffectedCount}`}
        />
        <MetricCard
          label="Critical Services (Crit ≥ 4)"
          value={`${s.criticalServicesAffected.length}`}
          sub={
            s.criticalServicesAffected.length > 0
              ? s.criticalServicesAffected.join(", ")
              : "None degraded below 85%"
          }
        />
        <MetricCard
          label="Mitigated Components"
          value={`${s.mitigatedCount}`}
          sub="Buffered by active interventions"
        />
      </div>

      <div className="lde-panel-box">
        <h2 className="lde-panel-title" style={{ marginBottom: "8px" }}>
          Calculation Transparency & Formula Trace
        </h2>
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "12px",
            color: "var(--text-ivory)",
            backgroundColor: "var(--bg-navy-grey)",
            border: "1px solid var(--border-subtle)",
            padding: "10px 12px",
            marginBottom: "10px",
          }}
        >
          {s.formulaSummary}
        </div>
        <ul
          style={{
            margin: 0,
            paddingLeft: "18px",
            fontSize: "12px",
            lineHeight: 1.65,
            color: "var(--text-warm-grey)",
          }}
        >
          {simulation.methodologyNotes.map((note, idx) => (
            <li key={idx}>{note}</li>
          ))}
        </ul>
      </div>

      <div className="lde-panel-box" style={{ overflowX: "auto" }}>
        <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
          Component-by-Component Rule Audit
        </h2>
        <table className="lde-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Component</th>
              <th>Scope</th>
              <th>Raw Stress</th>
              <th>Eff. Backup</th>
              <th>Final Level</th>
              <th>Weighted Contrib</th>
              <th>Rule Explanation</th>
            </tr>
          </thead>
          <tbody>
            {simulation.nodeTraces.map((trace) => (
              <tr key={trace.componentId}>
                <td style={{ fontFamily: "var(--font-mono)" }}>
                  {trace.code}
                </td>
                <td>
                  <div style={{ fontWeight: 500 }}>{trace.name}</div>
                  <div
                    style={{
                      fontSize: "10.5px",
                      color: "var(--text-stone-grey)",
                    }}
                  >
                    Crit {trace.criticality}/5 · Hop{" "}
                    {trace.hopDistance === null ? "—" : trace.hopDistance}
                  </div>
                </td>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                  {trace.effectScope.toUpperCase()}
                </td>
                <td style={{ fontFamily: "var(--font-mono)" }}>
                  {Math.round(trace.rawIncomingStress * 100)}%
                </td>
                <td style={{ fontFamily: "var(--font-mono)" }}>
                  {Math.round(trace.effectiveBackupCapacity * 100)}%
                </td>
                <td style={{ fontFamily: "var(--font-mono)" }}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span className={`status-dot status-${trace.finalStatus}`} />
                    {Math.round(trace.finalLevel * 100)}%
                  </span>
                </td>
                <td style={{ fontFamily: "var(--font-mono)" }}>
                  {trace.weightedImpactContribution.toFixed(2)}
                </td>
                <td
                  style={{
                    fontSize: "11.5px",
                    color: "var(--text-warm-grey)",
                    maxWidth: "340px",
                  }}
                >
                  {trace.explanation}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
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
          fontSize: "15px",
          fontFamily: "var(--font-mono)",
          color: "var(--text-ivory)",
          marginTop: "6px",
        }}
      >
        {value}
      </div>
      {sub && (
        <div
          style={{
            fontSize: "11px",
            color: "var(--text-warm-grey)",
            marginTop: "4px",
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
}
