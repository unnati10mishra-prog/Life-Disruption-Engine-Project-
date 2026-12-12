import type {
  DependencyLink,
  InfrastructureComponent,
  NodeImpactTrace,
  OperationalStatus,
} from "../../types/lde";
import { getStatusLabel } from "../../scene3d/materials";

interface RightInspectorProps {
  component: InfrastructureComponent | null;
  allComponents: InfrastructureComponent[];
  dependencies: DependencyLink[];
  simulationTrace: NodeImpactTrace | null;
  isSimulationActive: boolean;
  onPreviewStatusChange: (id: string, status: OperationalStatus) => void;
}

const PREVIEW_STATUSES: { id: OperationalStatus; label: string }[] = [
  { id: "normal", label: "Normal" },
  { id: "warning", label: "Warning" },
  { id: "disrupted", label: "Disrupted" },
  { id: "recovered", label: "Mitigated" },
];

export function RightInspector({
  component,
  allComponents,
  dependencies,
  simulationTrace,
  isSimulationActive,
  onPreviewStatusChange,
}: RightInspectorProps) {
  if (!component) {
    return (
      <aside className="lde-sidebar-right">
        <div className="lde-panel-header">
          <h2 className="lde-panel-title">Component Inspector</h2>
        </div>
        <div className="lde-panel-scroll">
          <p
            style={{
              fontSize: "12px",
              lineHeight: 1.55,
              color: "var(--text-stone-grey)",
              margin: "8px 0",
            }}
          >
            Select any building or infrastructure asset in the 3D viewport or
            the left explorer to inspect its operational state, criticality, and
            dependencies.
          </p>
        </div>
      </aside>
    );
  }

  const byId = new Map(allComponents.map((c) => [c.id, c]));
  const incoming = dependencies.filter((d) => d.dependentId === component.id);
  const outgoing = dependencies.filter((d) => d.sourceId === component.id);

  return (
    <aside className="lde-sidebar-right">
      <div className="lde-panel-header">
        <h2 className="lde-panel-title">Component Inspector</h2>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            color: "var(--text-warm-grey)",
          }}
        >
          {component.code}
        </span>
      </div>

      <div className="lde-panel-scroll">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span className={`status-dot status-${component.status}`} />
          <h3
            style={{
              margin: 0,
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--text-ivory)",
            }}
          >
            {component.name}
          </h3>
        </div>

        <p
          style={{
            fontSize: "12px",
            lineHeight: 1.5,
            color: "var(--text-warm-grey)",
            margin: "8px 0 12px 0",
          }}
        >
          {component.description}
        </p>

        <div className="lde-kv-grid">
          <span className="lde-kv-label">Status</span>
          <span className="lde-kv-value">
            {getStatusLabel(component.status)}
          </span>

          <span className="lde-kv-label">Op. Level</span>
          <span className="lde-kv-value">
            {Math.round(component.operationalLevel * 100)}%
          </span>

          <span className="lde-kv-label">Category</span>
          <span className="lde-kv-value">{component.category}</span>

          <span className="lde-kv-label">Criticality</span>
          <span className="lde-kv-value">{component.criticality} / 5</span>

          <span className="lde-kv-label">Capacity</span>
          <span className="lde-kv-value">{component.capacityLabel || "—"}</span>

          <span className="lde-kv-label">Backup Buffer</span>
          <span className="lde-kv-value">
            {Math.round(component.backupCapacity * 100)}%
          </span>

          <span className="lde-kv-label">3D Coords</span>
          <span className="lde-kv-value">
            ({component.location.x}, {component.location.z}) · H{" "}
            {component.location.height}m
          </span>
        </div>

        {isSimulationActive && simulationTrace ? (
          <div
            style={{
              borderTop: "1px solid var(--border-subtle)",
              paddingTop: "12px",
              marginBottom: "14px",
            }}
          >
            <div
              style={{
                fontSize: "10px",
                fontWeight: 600,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "var(--text-stone-grey)",
                marginBottom: "6px",
              }}
            >
              Simulation Propagation Trace
            </div>

            <div
              style={{
                backgroundColor: "var(--bg-navy-grey)",
                border: "1px solid var(--border-subtle)",
                padding: "8px 10px",
                fontSize: "11.5px",
                lineHeight: 1.5,
                color: "var(--text-ivory)",
                borderRadius: "var(--radius-sharp)",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "10.5px",
                  color: "var(--text-warm-grey)",
                  marginBottom: "4px",
                }}
              >
                Scope: {simulationTrace.effectScope.toUpperCase()} · Hop:{" "}
                {simulationTrace.hopDistance === null
                  ? "—"
                  : simulationTrace.hopDistance}
              </div>
              <div>{simulationTrace.explanation}</div>
              {simulationTrace.contributingSources.length > 0 && (
                <ul
                  style={{
                    margin: "6px 0 0 0",
                    paddingLeft: "16px",
                    fontSize: "10.5px",
                    fontFamily: "var(--font-mono)",
                    color: "var(--text-stone-grey)",
                  }}
                >
                  {simulationTrace.contributingSources.map((src, i) => (
                    <li key={i}>{src}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <div
            style={{
              borderTop: "1px solid var(--border-subtle)",
              paddingTop: "12px",
              marginBottom: "14px",
            }}
          >
            <div
              style={{
                fontSize: "10px",
                fontWeight: 600,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "var(--text-stone-grey)",
                marginBottom: "6px",
              }}
            >
              Visual State Preview
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "4px",
              }}
            >
              {PREVIEW_STATUSES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`lde-btn-ghost ${component.status === st.id ? "is-active" : ""}`}
                  style={{
                    backgroundColor:
                      component.status === st.id
                        ? "var(--surface-elevated)"
                        : "transparent",
                    color:
                      component.status === st.id
                        ? "var(--text-ivory)"
                        : "var(--text-warm-grey)",
                  }}
                  onClick={() => onPreviewStatusChange(component.id, st.id)}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <DependencyListSection
          title={`Depends On (${incoming.length})`}
          items={incoming.map((d) => ({
            id: d.id,
            peerName: byId.get(d.sourceId)?.name ?? d.sourceId,
            type: d.dependencyType,
            strength: d.strength,
          }))}
          emptyText="No upstream dependencies."
        />

        <DependencyListSection
          title={`Supports (${outgoing.length})`}
          items={outgoing.map((d) => ({
            id: d.id,
            peerName: byId.get(d.dependentId)?.name ?? d.dependentId,
            type: d.dependencyType,
            strength: d.strength,
          }))}
          emptyText="No downstream dependents."
        />
      </div>
    </aside>
  );
}

function DependencyListSection({
  title,
  items,
  emptyText,
}: {
  title: string;
  items: { id: string; peerName: string; type: string; strength: number }[];
  emptyText: string;
}) {
  return (
    <div
      style={{
        borderTop: "1px solid var(--border-subtle)",
        paddingTop: "10px",
        marginTop: "10px",
      }}
    >
      <div
        style={{
          fontSize: "10px",
          fontWeight: 600,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: "var(--text-stone-grey)",
          marginBottom: "6px",
        }}
      >
        {title}
      </div>

      {items.length === 0 ? (
        <div style={{ fontSize: "11px", color: "var(--text-stone-grey)" }}>
          {emptyText}
        </div>
      ) : (
        items.map((item) => (
          <div
            key={item.id}
            style={{
              padding: "5px 7px",
              marginBottom: "4px",
              backgroundColor: "var(--bg-navy-grey)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-sharp)",
              fontSize: "11px",
            }}
          >
            <div style={{ color: "var(--text-ivory)", fontWeight: 500 }}>
              {item.peerName}
            </div>
            <div
              style={{
                color: "var(--text-stone-grey)",
                fontFamily: "var(--font-mono)",
                fontSize: "10px",
                marginTop: "2px",
              }}
            >
              {item.type} · strength {item.strength.toFixed(2)}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
