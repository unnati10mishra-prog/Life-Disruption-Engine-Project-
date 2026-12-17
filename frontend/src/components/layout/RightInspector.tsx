import type {
  DependencyLink,
  InfrastructureComponent,
  NodeImpactTrace,
  OperationalStatus,
} from "../../types/lde";
import { STATUS_HEX, getStatusLabel } from "../../scene3d/materials";
import { CategoryIcon } from "../icons/ArchIcons";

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
          <h2 className="lde-panel-title">Asset Inspector</h2>
        </div>
        <div className="lde-panel-scroll">
          <p
            style={{
              fontSize: "12px",
              lineHeight: 1.6,
              color: "var(--text-stone-grey)",
              margin: "8px 0",
            }}
          >
            Click any building in the 3D digital twin or select an asset from
            the left explorer to inspect operational capacity, criticality, and
            network dependencies.
          </p>
        </div>
      </aside>
    );
  }

  const byId = new Map(allComponents.map((c) => [c.id, c]));
  const incoming = dependencies.filter((d) => d.dependentId === component.id);
  const outgoing = dependencies.filter((d) => d.sourceId === component.id);

  const opPct = Math.round(component.operationalLevel * 100);
  const backupPct = Math.round(component.backupCapacity * 100);

  return (
    <aside className="lde-sidebar-right">
      <div className="lde-panel-header">
        <h2 className="lde-panel-title">Asset Inspector</h2>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            color: "var(--text-ivory)",
            backgroundColor: "var(--bg-obsidian)",
            padding: "2px 6px",
            border: "1px solid var(--border-subtle)",
          }}
        >
          {component.code}
        </span>
      </div>

      <div className="lde-panel-scroll">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ color: "var(--accent-brass)", display: "inline-flex" }}>
            <CategoryIcon category={component.category} size={16} />
          </span>
          <h3
            style={{
              margin: 0,
              fontSize: "14.5px",
              fontWeight: 600,
              color: "var(--text-ivory)",
            }}
          >
            {component.name}
          </h3>
        </div>

        <div style={{ marginTop: "8px" }}>
          <span className="lde-status-pill">
            <span className={`status-dot status-${component.status}`} />
            {getStatusLabel(component.status).toUpperCase()}
          </span>
        </div>

        <p
          style={{
            fontSize: "12px",
            lineHeight: 1.55,
            color: "var(--text-warm-grey)",
            margin: "10px 0 14px 0",
          }}
        >
          {component.description}
        </p>

        {/* Visual Operational Level & Backup Meters */}
        <div
          style={{
            backgroundColor: "var(--bg-obsidian)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-sharp)",
            padding: "10px 12px",
            marginBottom: "14px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "11px",
              fontFamily: "var(--font-mono)",
              marginBottom: "5px",
            }}
          >
            <span style={{ color: "var(--text-stone-grey)" }}>OPERATIONAL LEVEL</span>
            <span style={{ color: "var(--text-ivory)" }}>{opPct}%</span>
          </div>
          <div className="lde-meter-track" style={{ height: "7px", marginBottom: "10px" }}>
            <div
              className="lde-meter-fill"
              style={{
                width: `${opPct}%`,
                backgroundColor: STATUS_HEX[component.status],
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "11px",
              fontFamily: "var(--font-mono)",
              marginBottom: "5px",
            }}
          >
            <span style={{ color: "var(--text-stone-grey)" }}>BASE BACKUP BUFFER</span>
            <span style={{ color: "var(--accent-brass)" }}>{backupPct}%</span>
          </div>
          <div className="lde-meter-track" style={{ height: "5px" }}>
            <div
              className="lde-meter-fill"
              style={{
                width: `${backupPct}%`,
                backgroundColor: "var(--accent-brass)",
              }}
            />
          </div>
        </div>

        <div className="lde-kv-grid">
          <span className="lde-kv-label">Category</span>
          <span className="lde-kv-value">{component.category}</span>

          <span className="lde-kv-label">Criticality</span>
          <span className="lde-kv-value">
            <span className="lde-pips" style={{ verticalAlign: "middle", marginRight: "6px" }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={`lde-pip ${n <= component.criticality ? "is-filled" : ""}`}
                />
              ))}
            </span>
            {component.criticality}/5
          </span>

          <span className="lde-kv-label">Capacity</span>
          <span className="lde-kv-value">{component.capacityLabel || "—"}</span>

          <span className="lde-kv-label">Base Recovery</span>
          <span className="lde-kv-value">{component.recoveryHoursBase} hrs</span>

          <span className="lde-kv-label">3D Footprint</span>
          <span className="lde-kv-value">
            ({component.location.x}, {component.location.z}) · H {component.location.height}m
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
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "var(--accent-brass)",
                marginBottom: "6px",
              }}
            >
              Propagation Rule Trace
            </div>

            <div
              style={{
                backgroundColor: "var(--bg-obsidian)",
                border: "1px solid var(--border-strong)",
                borderLeft: `3px solid ${STATUS_HEX[component.status]}`,
                padding: "9px 11px",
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
                  color: "var(--accent-brass)",
                  marginBottom: "4px",
                }}
              >
                {simulationTrace.effectScope.toUpperCase()} · HOP{" "}
                {simulationTrace.hopDistance === null
                  ? "—"
                  : simulationTrace.hopDistance}{" "}
                · EST. RECOVERY {simulationTrace.estimatedRecoveryHours.toFixed(1)}h
              </div>
              <div>{simulationTrace.explanation}</div>
              {simulationTrace.contributingSources.length > 0 && (
                <ul
                  style={{
                    margin: "7px 0 0 0",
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
                letterSpacing: "0.08em",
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
                gap: "5px",
              }}
            >
              {PREVIEW_STATUSES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`lde-btn-ghost ${component.status === st.id ? "is-active" : ""}`}
                  onClick={() => onPreviewStatusChange(component.id, st.id)}
                >
                  <span className={`status-dot status-${st.id}`} />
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
          letterSpacing: "0.08em",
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
              padding: "6px 8px",
              marginBottom: "5px",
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
                display: "flex",
                justifyContent: "space-between",
                color: "var(--text-stone-grey)",
                fontFamily: "var(--font-mono)",
                fontSize: "10px",
                marginTop: "3px",
              }}
            >
              <span>{item.type}</span>
              <span style={{ color: "var(--accent-brass)" }}>
                {Math.round(item.strength * 100)}%
              </span>
            </div>
            <div className="lde-meter-track" style={{ height: "3px", marginTop: "4px" }}>
              <div
                className="lde-meter-fill"
                style={{
                  width: `${Math.round(item.strength * 100)}%`,
                  backgroundColor: "var(--accent-brass)",
                }}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );
}
