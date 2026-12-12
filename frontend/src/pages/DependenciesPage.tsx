import { useMemo, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MarkerType,
  type Edge,
  type Node,
} from "reactflow";
import "reactflow/dist/style.css";
import type {
  DependencyLink,
  DependencyType,
  EnvironmentSummary,
  InfrastructureComponent,
} from "../types/lde";

interface DependenciesPageProps {
  environment: EnvironmentSummary | null;
  components: InfrastructureComponent[];
  dependencies: DependencyLink[];
  onCreateDependency: (input: {
    sourceId: string;
    dependentId: string;
    dependencyType: DependencyType;
    strength: number;
    description: string;
  }) => Promise<void>;
  onDeleteDependency: (depId: string) => Promise<void>;
}

export function DependenciesPage({
  environment,
  components,
  dependencies,
  onCreateDependency,
  onDeleteDependency,
}: DependenciesPageProps) {
  const [sourceId, setSourceId] = useState("");
  const [dependentId, setDependentId] = useState("");
  const [depType, setDepType] = useState<DependencyType>("power_supply");
  const [strength, setStrength] = useState<number>(0.8);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const byId = useMemo(
    () => new Map(components.map((c) => [c.id, c])),
    [components]
  );

  // Project 3D site coordinates (x, z) cleanly onto the 2D engineering graph canvas
  const nodes: Node[] = useMemo(
    () =>
      components.map((comp) => ({
        id: comp.id,
        position: {
          x: comp.location.x * 18 + 360,
          y: comp.location.z * 14 + 260,
        },
        data: { label: `${comp.code} · ${comp.name}` },
        style: {
          backgroundColor: "#272d35",
          color: "#eae6df",
          border: "1px solid #4d545e",
          borderRadius: "2px",
          fontSize: "11px",
          fontFamily: "var(--font-mono)",
          padding: "6px 10px",
          width: 175,
        },
      })),
    [components]
  );

  const edges: Edge[] = useMemo(
    () =>
      dependencies.map((dep) => ({
        id: dep.id,
        source: dep.sourceId,
        target: dep.dependentId,
        label: `${dep.dependencyType.replace("_", " ")} (${dep.strength.toFixed(2)})`,
        markerEnd: { type: MarkerType.ArrowClosed, color: "#8d9299" },
        style: {
          stroke: "#8d9299",
          strokeWidth: 1 + dep.strength * 1.4,
        },
        labelStyle: {
          fill: "#b8b2a8",
          fontSize: 9.5,
          fontFamily: "var(--font-mono)",
        },
        labelBgStyle: {
          fill: "#191c20",
          fillOpacity: 0.85,
        },
      })),
    [dependencies]
  );

  if (!environment) {
    return (
      <div className="lde-page-wide">
        <div className="lde-panel-box">
          Select or create an environment first to manage dependencies.
        </div>
      </div>
    );
  }

  const effectiveSource = sourceId || components[0]?.id || "";
  const effectiveDependent =
    dependentId || components[1]?.id || components[0]?.id || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveSource || !effectiveDependent) return;
    setBusy(true);
    setError(null);
    try {
      await onCreateDependency({
        sourceId: effectiveSource,
        dependentId: effectiveDependent,
        dependencyType: depType,
        strength,
        description: description.trim(),
      });
      setDescription("");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to create dependency"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lde-page-wide">
      <div className="lde-page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 600 }}>
            Dependency Workspace & 2D Network Graph (FR-03)
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12px",
              color: "var(--text-warm-grey)",
            }}
          >
            Define how a source component supports a dependent component. Strength
            controls partial degradation rather than automatic total failure.
          </p>
        </div>
      </div>

      {error && <div className="lde-error-banner">{error}</div>}

      <div className="lde-grid-2">
        <div className="lde-panel-box">
          <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
            Directed Dependency Network ({dependencies.length} edges)
          </h2>
          <div className="lde-graph-canvas">
            <ReactFlow nodes={nodes} edges={edges} fitView>
              <Background color="#30363e" gap={20} />
              <Controls />
            </ReactFlow>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <form className="lde-panel-box" onSubmit={handleSubmit}>
            <h2 className="lde-panel-title" style={{ marginBottom: "12px" }}>
              Add Dependency Link
            </h2>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="dep-src">
                Source Component (Provider)
              </label>
              <select
                id="dep-src"
                className="lde-input"
                value={effectiveSource}
                onChange={(e) => setSourceId(e.target.value)}
              >
                {components.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="dep-dst">
                Dependent Component (Consumer)
              </label>
              <select
                id="dep-dst"
                className="lde-input"
                value={effectiveDependent}
                onChange={(e) => setDependentId(e.target.value)}
              >
                {components.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
              }}
            >
              <div className="lde-form-row">
                <label className="lde-form-label" htmlFor="dep-type">
                  Dependency Type
                </label>
                <select
                  id="dep-type"
                  className="lde-input"
                  value={depType}
                  onChange={(e) =>
                    setDepType(e.target.value as DependencyType)
                  }
                >
                  <option value="power_supply">Power Supply</option>
                  <option value="water_supply">Water Supply</option>
                  <option value="data_link">Data Link</option>
                  <option value="physical_access">Physical Access</option>
                  <option value="operational">Operational</option>
                </select>
              </div>

              <div className="lde-form-row">
                <label className="lde-form-label" htmlFor="dep-strength">
                  Strength ({strength.toFixed(2)})
                </label>
                <input
                  id="dep-strength"
                  type="range"
                  min={0.05}
                  max={1.0}
                  step={0.05}
                  value={strength}
                  onChange={(e) => setStrength(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="dep-desc">
                Description
              </label>
              <input
                id="dep-desc"
                className="lde-input"
                placeholder="e.g., 11kV substation feeder"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="lde-btn"
              disabled={busy || components.length < 2}
            >
              Create Dependency
            </button>
          </form>

          <div
            className="lde-panel-box"
            style={{ maxHeight: "260px", overflowY: "auto" }}
          >
            <h2 className="lde-panel-title" style={{ marginBottom: "8px" }}>
              Configured Links
            </h2>
            <table className="lde-table">
              <thead>
                <tr>
                  <th>Source → Dependent</th>
                  <th>Strength</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {dependencies.map((dep) => (
                  <tr key={dep.id}>
                    <td>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                        {byId.get(dep.sourceId)?.code ?? "?"} →{" "}
                        {byId.get(dep.dependentId)?.code ?? "?"}
                      </div>
                      <div
                        style={{
                          fontSize: "10.5px",
                          color: "var(--text-stone-grey)",
                        }}
                      >
                        {dep.dependencyType}
                      </div>
                    </td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>
                      {dep.strength.toFixed(2)}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="lde-btn-danger"
                        onClick={() => onDeleteDependency(dep.id)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
