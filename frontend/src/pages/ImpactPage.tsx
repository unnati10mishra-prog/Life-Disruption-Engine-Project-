import type { ScreenId, SimulationResult } from "../types/lde";
import { RecoveryTimelineChart } from "../components/charts/RecoveryTimelineChart";

interface ImpactPageProps {
  simulation: SimulationResult | null;
  onNavigate: (screen: ScreenId) => void;
}

export function ImpactPage({ simulation, onNavigate }: ImpactPageProps) {
  if (!simulation) {
    return (
      <div className="lde-page-wide">
        <div className="lde-panel-box" style={{ maxWidth: "680px" }}>
          <div className="lde-page-eyebrow">FR-06 · Impact Analysis</div>
          <h1 style={{ margin: "0 0 8px 0", fontSize: "18px" }}>
            No Active Simulation Run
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
          <div className="lde-page-eyebrow">
            FR-06 · Transparent Rule Audit · Engine {simulation.ruleVersion}
          </div>
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>
            Impact Analysis — {simulation.scenarioName}
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12px",
              color: "var(--text-warm-grey)",
            }}
          >
            {simulation.disclaimer}
          </p>
        </div>

        <button
          type="button"
          className="lde-btn"
          onClick={() => onNavigate("workspace")}
        >
          Return to 3D Twin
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
          accent="var(--status-warning)"
        />
        <MetricCard
          label="Total Affected Assets"
          value={`${s.totalAffectedCount} / ${s.totalComponents}`}
          sub={`Initial ${s.initiallyDisruptedCount} · Direct ${s.directlyAffectedCount} · Indirect ${s.indirectlyAffectedCount}`}
          accent="var(--status-disrupted)"
        />
        <MetricCard
          label="Critical Services (Crit ≥ 4)"
          value={`${s.criticalServicesAffected.length}`}
          sub={
            s.criticalServicesAffected.length > 0
              ? s.criticalServicesAffected.join(", ")
              : "None degraded below 85%"
          }
          accent="var(--accent-brass)"
        />
        <MetricCard
          label="Est. Full Recovery"
          value={`${s.estimatedFullRecoveryHours.toFixed(1)} hrs`}
          sub={`Mitigated assets: ${s.mitigatedCount}`}
          accent="var(--status-recovered)"
        />
      </div>

      <div className="lde-panel-box">
        <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
          Estimated Recovery Timeline (Rule-Based Hours to Restore)
        </h2>
        <RecoveryTimelineChart
          primaryLabel={simulation.scenarioName}
          primaryPoints={simulation.recoveryTimeline}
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
            backgroundColor: "var(--bg-obsidian)",
            border: "1px solid var(--border-strong)",
            borderLeft: "3px solid var(--accent-brass)",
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
              <th>Est. Recovery</th>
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
                  {trace.estimatedRecoveryHours.toFixed(1)}h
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
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent: string;
}) {
  return (
    <div className="lde-kpi-card" style={{ borderTopColor: accent }}>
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
          fontSize: "16px",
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
            marginTop: "5px",
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
}
