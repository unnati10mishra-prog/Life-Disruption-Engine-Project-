import type { InfrastructureComponent } from "../../types/lde";

interface BottomBarProps {
  selectedComponent: InfrastructureComponent | null;
  affectedCount: number;
  totalCount: number;
  onResetStatuses: () => void;
  onGoToSimulation: () => void;
}

export function BottomBar({
  selectedComponent,
  affectedCount,
  totalCount,
  onResetStatuses,
  onGoToSimulation,
}: BottomBarProps) {
  return (
    <footer className="lde-bottombar">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "14px",
          fontSize: "11px",
          fontFamily: "var(--font-mono)",
          color: "var(--text-warm-grey)",
        }}
      >
        <span>
          SELECTED:{" "}
          <strong style={{ color: "var(--text-ivory)" }}>
            {selectedComponent ? `${selectedComponent.code} (${selectedComponent.name})` : "NONE"}
          </strong>
        </span>
        <span style={{ color: "var(--border-strong)" }}>|</span>
        <span>
          AFFECTED (PREVIEW): {affectedCount} / {totalCount}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <button
          type="button"
          className="lde-btn-ghost"
          onClick={onResetStatuses}
        >
          Reset Visual Preview
        </button>
        <button type="button" className="lde-btn" onClick={onGoToSimulation}>
          Simulation Console (Phase 4–5)
        </button>
      </div>
    </footer>
  );
}
