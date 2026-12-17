import type {
  InfrastructureComponent,
  SimulationResult,
} from "../../types/lde";
import { PauseIcon, PlayIcon } from "../icons/ArchIcons";

interface BottomBarProps {
  selectedComponent: InfrastructureComponent | null;
  affectedCount: number;
  totalCount: number;
  simulation: SimulationResult | null;
  activeStepIndex: number;
  isPlayingCascade: boolean;
  onTogglePlayCascade: () => void;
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
  isPlayingCascade,
  onTogglePlayCascade,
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
          ASSET:{" "}
          <strong style={{ color: "var(--accent-brass)" }}>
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
            <button
              type="button"
              className="lde-btn"
              onClick={onTogglePlayCascade}
              title="Animate step-by-step cascade"
            >
              {isPlayingCascade ? <PauseIcon /> : <PlayIcon />}
              {isPlayingCascade ? "Pause" : "Play Cascade"}
            </button>

            {simulation.steps.map((step) => (
              <button
                key={step.stepIndex}
                type="button"
                className={`lde-btn-ghost ${
                  activeStepIndex === step.stepIndex ? "is-active" : ""
                }`}
                onClick={() => onSelectStep(step.stepIndex)}
              >
                Step {step.stepIndex}
              </button>
            ))}

            <button
              type="button"
              className="lde-btn-ghost"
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
              Reset View
            </button>
            <button
              type="button"
              className="lde-btn"
              onClick={onOpenDisruption}
            >
              <PlayIcon /> Configure & Run Disruption
            </button>
          </>
        )}
      </div>
    </footer>
  );
}
