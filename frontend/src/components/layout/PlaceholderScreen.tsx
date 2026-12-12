import type { EnvironmentSummary, ScreenId } from "../../types/lde";

interface PlaceholderScreenProps {
  screenId: Exclude<ScreenId, "workspace">;
  environment: EnvironmentSummary;
  componentCount: number;
  dependencyCount: number;
  onOpenWorkspace: () => void;
}

const SCREEN_META: Record<
  Exclude<ScreenId, "workspace">,
  { title: string; phase: string; summary: string; plannedFeatures: string[] }
> = {
  overview: {
    title: "Environment Overview",
    phase: "Phase 2 Shell · Live Data in Phase 3",
    summary:
      "Entry point summarizing modeled environments, asset counts, and quick access to the interactive 3D digital twin.",
    plannedFeatures: [
      "Environment cards with type (Campus, Hospital, City, Industrial)",
      "Synthetic sample disclaimer and data-source indicators",
      "Direct launch into the 3D Workspace",
    ],
  },
  environments: {
    title: "Environment Management (FR-01)",
    phase: "Phase 3",
    summary:
      "Create, edit, inspect, and delete infrastructure environments persisted in the backend database.",
    plannedFeatures: [
      "Create new environments beyond the initial campus baseline",
      "Edit metadata and environment types",
      "Delete with safe cascade confirmation",
    ],
  },
  infrastructure: {
    title: "Infrastructure Management (FR-02)",
    phase: "Phase 3",
    summary:
      "Manage physical and service components, criticality ratings, capacity, backup buffers, and 3D site placement.",
    plannedFeatures: [
      "Sortable component table & add/edit drawer",
      "Criticality (1–5) and backup capacity settings",
      "3D coordinate and building archetype placement",
    ],
  },
  dependencies: {
    title: "Dependency Workspace (FR-03)",
    phase: "Phase 3",
    summary:
      "Define directed source-to-dependent relationships with dependency strength and inspect them on a 2D network graph.",
    plannedFeatures: [
      "Interactive 2D node-link graph",
      "Create/edit/remove links with dependency strength (0.0–1.0)",
      "Self-loop and duplicate edge validation",
    ],
  },
  disruption: {
    title: "Disruption Configuration (FR-04)",
    phase: "Phase 5",
    summary:
      "Configure named hypothetical disruptions specifying target component, severity, start step, and duration.",
    plannedFeatures: [
      "Target selector and severity slider (0–100%)",
      "Mandatory hypothetical scenario labelling",
      "Input validation before simulation run",
    ],
  },
  simulation: {
    title: "Simulation Workspace (FR-05)",
    phase: "Phase 4–5",
    summary:
      "Execute the transparent NetworkX propagation engine and inspect step-by-step cascading transitions.",
    plannedFeatures: [
      "Step 0 (initial), Step 1 (direct), Step 2+ (indirect) cascade trace",
      "Human-readable explanation for every affected node",
      "Synchronized updates to the 3D digital twin",
    ],
  },
  impact: {
    title: "Impact Analysis (FR-06)",
    phase: "Phase 4–5",
    summary:
      "Traceable breakdown of affected counts, critical services impacted, and documented score formulas.",
    plannedFeatures: [
      "Initially vs. directly vs. indirectly affected counts",
      "Critical service impact breakdown",
      "Full formula transparency (no black-box scores)",
    ],
  },
  comparison: {
    title: "Scenario Comparison (FR-08)",
    phase: "Phase 6",
    summary:
      "Compare a baseline disruption run side-by-side against an intervention-mitigated run.",
    plannedFeatures: [
      "Baseline vs. Intervention delta summary",
      "Component-level status improvement table",
      "Restrained comparison charts",
    ],
  },
  history: {
    title: "Simulation History & Reports (FR-09 / FR-10)",
    phase: "Phase 6",
    summary:
      "Reopen immutable historical simulation snapshots and generate clearly labelled hypothetical analytical reports.",
    plannedFeatures: [
      "Timestamped archive of saved simulation runs",
      "Reopen frozen input & result snapshots",
      "Exportable analytical report clearly stamped synthetic",
    ],
  },
};

export function PlaceholderScreen({
  screenId,
  environment,
  componentCount,
  dependencyCount,
  onOpenWorkspace,
}: PlaceholderScreenProps) {
  const meta = SCREEN_META[screenId];

  return (
    <div className="lde-screen-page">
      <div className="lde-screen-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginBottom: "14px",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "11px",
              color: "var(--text-stone-grey)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            {meta.phase}
          </span>
          <button type="button" className="lde-btn" onClick={onOpenWorkspace}>
            Open 3D Workspace
          </button>
        </div>

        <h1 style={{ margin: "0 0 8px 0", fontSize: "20px", fontWeight: 600 }}>
          {meta.title}
        </h1>
        <p
          style={{
            margin: "0 0 18px 0",
            fontSize: "13px",
            lineHeight: 1.6,
            color: "var(--text-warm-grey)",
          }}
        >
          {meta.summary}
        </p>

        {screenId === "overview" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: "10px",
              marginBottom: "18px",
            }}
          >
            <MetricBox label="Active Environment" value={environment.name} />
            <MetricBox
              label="Modeled Components"
              value={`${componentCount} (Synthetic)`}
            />
            <MetricBox
              label="Dependency Links"
              value={`${dependencyCount} directed edges`}
            />
          </div>
        )}

        <div
          style={{
            borderTop: "1px solid var(--border-subtle)",
            paddingTop: "14px",
          }}
        >
          <div
            style={{
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "var(--text-stone-grey)",
              marginBottom: "8px",
            }}
          >
            Planned Capabilities
          </div>
          <ul
            style={{
              margin: 0,
              paddingLeft: "18px",
              color: "var(--text-warm-grey)",
              fontSize: "12.5px",
              lineHeight: 1.8,
            }}
          >
            {meta.plannedFeatures.map((feat) => (
              <li key={feat}>{feat}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        backgroundColor: "var(--bg-navy-grey)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-sharp)",
        padding: "10px 12px",
      }}
    >
      <div
        style={{
          fontSize: "10px",
          color: "var(--text-stone-grey)",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: "13px",
          fontFamily: "var(--font-mono)",
          color: "var(--text-ivory)",
          marginTop: "4px",
        }}
      >
        {value}
      </div>
    </div>
  );
}
