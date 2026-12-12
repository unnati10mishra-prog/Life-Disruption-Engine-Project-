import type {
  InfrastructureComponent,
  SimulationResult,
} from "../../types/lde";

interface BottomBarProps {
  selectedComponent: InfrastructureComponent | null;
  affectedCount: number;
  totalCount: number;
  simulation: SimulationResult | null;
  activeStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
  onClearSimulation: () => void;
  onOpenDisruption: () => void;
  onOpenImpact: () => void;
}

export function BottomBar({
  selectedComponent,
  affectedCount,
  totalCount,
  simulation,
  activeStepIndex,
  onSelectStep,
  onClearSimulation,
  onOpenDisruption,
  onOpenImpact,
}: BottomBarProps) {
  return (
    <footer className="lde-bottombar">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          fontSize: "11px",
          fontFamily: "var(--font-mono)",
          color: "var(--text-warm-grey)",
          overflow: "hidden",
        }}
      >
        <span>
          SELECTED:{" "}
          <strong style={{ color: "var(--text-ivory)" }}>
            {selectedComponent ? selectedComponent.code : "NONE"}
          </strong>
        </span>
        <span style={{ color: "var(--border-strong)" }}>|</span>
        <span>
          AFFECTED: {affectedCount}/{totalCount}
        </span>

        {simulation && (
          <>
            <span style={{ color: "var(--border-strong)" }}>|</span>
            <span style={{ color: "var(--text-ivory)" }}>
              IMPACT: {simulation.impactSummary.overallImpactScore.toFixed(1)}%
            </span>
          </>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        {simulation ? (
          <>
            <span
              style={{
                fontSize: "10.5px",
                fontFamily: "var(--font-mono)",
                color: "var(--text-stone-grey)",
                marginRight: "4px",
              }}
            >
              CASCADE:
            </span>
            {simulation.steps.map((step) => (
              <button
                key={step.stepIndex}
                type="button"
                className={`lde-btn-ghost ${
                  activeStepIndex === step.stepIndex ? "is-active" : ""
                }`}
                style={{
                  color:
                    activeStepIndex === step.stepIndex
                      ? "var(--text-ivory)"
                      : "var(--text-stone-grey)",
                  backgroundColor:
                    activeStepIndex === step.stepIndex
                      ? "var(--surface-elevated)"
                      : "transparent",
                }}
                onClick={() => onSelectStep(step.stepIndex)}
              >
                Step {step.stepIndex}
              </button>
            ))}
            <button
              type="button"
              className="lde-btn"
              onClick={onOpenImpact}
            >
              Impact Report
            </button>
            <button
              type="button"
              className="lde-btn-ghost"
              onClick={onClearSimulation}
            >
              Clear
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="lde-btn-ghost"
              onClick={onClearSimulation}
            >
              Reset View States
            </button>
            <button
              type="button"
              className="lde-btn"
              onClick={onOpenDisruption}
            >
              Configure & Run Disruption
            </button>
          </>
        )}
      </div>
    </footer>
  );
}
