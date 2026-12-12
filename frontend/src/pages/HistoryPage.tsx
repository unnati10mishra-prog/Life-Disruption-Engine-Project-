import { useState } from "react";
import type {
  DependencyLink,
  EnvironmentSummary,
  InfrastructureComponent,
  SimulationHistorySummary,
  SimulationResult,
} from "../types/lde";
import * as api from "../api/client";
import { buildAnalyticalReportMarkdown } from "../utils/reportGenerator";

interface HistoryPageProps {
  environment: EnvironmentSummary | null;
  components: InfrastructureComponent[];
  dependencies: DependencyLink[];
  history: SimulationHistorySummary[];
  onReopenSimulation: (simId: string) => Promise<void>;
  onDeleteSimulation: (simId: string) => Promise<void>;
}

export function HistoryPage({
  environment,
  components,
  dependencies,
  history,
  onReopenSimulation,
  onDeleteSimulation,
}: HistoryPageProps) {
  const [reportMarkdown, setReportMarkdown] = useState<string | null>(null);
  const [reportTitle, setReportTitle] = useState<string>("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!environment) {
    return (
      <div className="lde-page-wide">
        <div className="lde-panel-box">
          Select an environment to inspect saved simulation history.
        </div>
      </div>
    );
  }

  const handleGenerateReport = async (item: SimulationHistorySummary) => {
    setBusyId(item.id);
    setError(null);
    try {
      const sim: SimulationResult = await api.getSavedSimulation(item.id);
      let baseline: SimulationResult | null = null;
      if (sim.baselineSimulationId) {
        try {
          baseline = await api.getSavedSimulation(sim.baselineSimulationId);
        } catch {
          baseline = null;
        }
      }
      const md = buildAnalyticalReportMarkdown({
        environment,
        components,
        dependencies,
        simulation: sim,
        baseline,
      });
      setReportTitle(sim.scenarioName);
      setReportMarkdown(md);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to generate report"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!reportMarkdown) return;
    const blob = new Blob([reportMarkdown], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${reportTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "lde-report"}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="lde-page-wide">
      <div className="lde-page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 600 }}>
            Simulation History & Analytical Reports (FR-09 / FR-10)
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12px",
              color: "var(--text-warm-grey)",
            }}
          >
            Environment: <strong>{environment.name}</strong> — Reopen frozen
            simulation snapshots or export clearly labelled hypothetical reports.
          </p>
        </div>
      </div>

      {error && <div className="lde-error-banner">{error}</div>}

      <div className="lde-panel-box" style={{ overflowX: "auto" }}>
        <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
          Saved Simulation Runs ({history.length})
        </h2>

        {history.length === 0 ? (
          <p style={{ fontSize: "12.5px", color: "var(--text-stone-grey)" }}>
            No simulations saved yet for this environment. Run a disruption
            scenario to record history.
          </p>
        ) : (
          <table className="lde-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Scenario</th>
                <th>Disruption</th>
                <th>Interventions</th>
                <th>Affected</th>
                <th>Impact Score</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                    {new Date(item.createdAt).toLocaleString()}
                  </td>
                  <td style={{ fontWeight: 500 }}>{item.scenarioName}</td>
                  <td>
                    {item.disruptionName} ({Math.round(item.severity * 100)}%)
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>
                    {item.interventionCount}
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>
                    {item.totalAffectedCount} / {item.totalComponents}
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>
                    {item.overallImpactScore.toFixed(1)}%
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="lde-btn"
                        disabled={busyId === item.id}
                        onClick={() => onReopenSimulation(item.id)}
                      >
                        Reopen in 3D
                      </button>
                      <button
                        type="button"
                        className="lde-btn-ghost"
                        disabled={busyId === item.id}
                        onClick={() => handleGenerateReport(item)}
                      >
                        Report
                      </button>
                      <button
                        type="button"
                        className="lde-btn-danger"
                        onClick={() => onDeleteSimulation(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {reportMarkdown && (
        <div className="lde-panel-box">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "10px",
            }}
          >
            <h2 className="lde-panel-title">
              Analytical Report Preview — {reportTitle}
            </h2>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                className="lde-btn"
                onClick={handleDownloadMarkdown}
              >
                Download .md Report
              </button>
              <button
                type="button"
                className="lde-btn-ghost"
                onClick={() => window.print()}
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                className="lde-btn-ghost"
                onClick={() => setReportMarkdown(null)}
              >
                Close
              </button>
            </div>
          </div>

          <pre
            style={{
              margin: 0,
              padding: "14px",
              backgroundColor: "var(--bg-charcoal)",
              border: "1px solid var(--border-subtle)",
              fontFamily: "var(--font-mono)",
              fontSize: "11.5px",
              lineHeight: 1.55,
              color: "var(--text-ivory)",
              whiteSpace: "pre-wrap",
              maxHeight: "420px",
              overflowY: "auto",
            }}
          >
            {reportMarkdown}
          </pre>
        </div>
      )}
    </div>
  );
}
