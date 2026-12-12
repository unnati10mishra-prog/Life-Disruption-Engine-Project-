import type { ScreenId, SimulationResult } from "../types/lde";

interface SimulationPageProps {
  simulation: SimulationResult | null;
  activeStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
  onNavigate: (screen: ScreenId) => void;
}

export function SimulationPage({
  simulation,
  activeStepIndex,
  onSelectStep,
  onNavigate,
}: SimulationPageProps) {
  if (!simulation) {
    return (
      <div className="lde-page-wide">
        <div className="lde-panel-box" style={{ maxWidth: "680px" }}>
          <h1 style={{ margin: "0 0 8px 0", fontSize: "18px" }}>
            Simulation Workspace (FR-05)
          </h1>
          <p
            style={{
              margin: "0 0 16px 0",
              fontSize: "13px",
              color: "var(--text-warm-grey)",
            }}
          >
            No simulation has been executed yet in this session. Configure a
            hypothetical disruption to inspect step-by-step cascading propagation.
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

  const activeStep =
    simulation.steps[activeStepIndex] ??
    simulation.steps[simulation.steps.length - 1];

  return (
    <div className="lde-page-wide">
      <div className="lde-page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 600 }}>
            Simulation Workspace — {simulation.scenarioName}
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

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            className="lde-btn-ghost"
            onClick={() => onNavigate("impact")}
          >
            View Impact Analysis
          </button>
          <button
            type="button"
            className="lde-btn"
            onClick={() => onNavigate("workspace")}
          >
            Inspect Step in 3D
          </button>
        </div>
      </div>

      <div className="lde-grid-2">
        <div className="lde-panel-box">
          <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
            Propagation Timeline ({simulation.steps.length} steps)
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {simulation.steps.map((step) => (
              <button
                key={step.stepIndex}
                type="button"
                className={`lde-comp-item ${
                  activeStep.stepIndex === step.stepIndex ? "is-selected" : ""
                }`}
                style={{
                  border: "1px solid var(--border-subtle)",
                  padding: "10px 12px",
                }}
                onClick={() => onSelectStep(step.stepIndex)}
              >
                <div>
                  <div style={{ fontWeight: 500, fontSize: "12.5px" }}>
                    {step.label}
                  </div>
                  <div
                    style={{
                      fontSize: "11px",
                      fontFamily: "var(--font-mono)",
                      color: "var(--text-stone-grey)",
                      marginTop: "3px",
                    }}
                  >
                    Updated components: {step.changedComponentIds.length}
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "11px",
                    color: "var(--text-warm-grey)",
                  }}
                >
                  t = {step.stepIndex}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="lde-panel-box">
          <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
            Component States at Step {activeStep.stepIndex}
          </h2>

          <table className="lde-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Component</th>
                <th>Hop</th>
                <th>Level</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {activeStep.states.map((st) => (
                <tr key={st.componentId}>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{st.code}</td>
                  <td>{st.name}</td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>
                    {st.hopDistance === null ? "—" : st.hopDistance}
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>
                    {Math.round(st.operationalLevel * 100)}%
                  </td>
                  <td>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        fontFamily: "var(--font-mono)",
                        fontSize: "11px",
                      }}
                    >
                      <span className={`status-dot status-${st.status}`} />
                      {st.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
