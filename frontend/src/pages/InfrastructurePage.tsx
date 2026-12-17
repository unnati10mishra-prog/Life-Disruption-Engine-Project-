import { useState } from "react";
import type {
  BuildingArchetype,
  EnvironmentSummary,
  InfrastructureCategory,
  InfrastructureComponent,
  Location3D,
} from "../types/lde";

interface InfrastructurePageProps {
  environment: EnvironmentSummary | null;
  components: InfrastructureComponent[];
  onCreateComponent: (input: {
    code: string;
    name: string;
    category: InfrastructureCategory;
    description: string;
    criticality: number;
    capacityLabel: string;
    backupCapacity: number;
    recoveryHoursBase: number;
    location: Location3D;
  }) => Promise<void>;
  onUpdateComponent: (
    compId: string,
    input: {
      code: string;
      name: string;
      category: InfrastructureCategory;
      description: string;
      criticality: number;
      capacityLabel: string;
      backupCapacity: number;
      recoveryHoursBase: number;
      location: Location3D;
    }
  ) => Promise<void>;
  onDeleteComponent: (compId: string) => Promise<void>;
}

const DEFAULT_LOCATION: Location3D = {
  x: 0,
  y: 0,
  z: 0,
  width: 6,
  depth: 5,
  height: 4.5,
  rotationY: 0,
  archetype: "academic_block",
};

export function InfrastructurePage({
  environment,
  components,
  onCreateComponent,
  onUpdateComponent,
  onDeleteComponent,
}: InfrastructurePageProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<InfrastructureCategory>("academic");
  const [description, setDescription] = useState("");
  const [criticality, setCriticality] = useState<number>(3);
  const [capacityLabel, setCapacityLabel] = useState("");
  const [backupCapacity, setBackupCapacity] = useState<number>(0.1);
  const [recoveryHoursBase, setRecoveryHoursBase] = useState<number>(4.0);
  const [locX, setLocX] = useState<number>(0);
  const [locZ, setLocZ] = useState<number>(0);
  const [width, setWidth] = useState<number>(DEFAULT_LOCATION.width);
  const [depth, setDepth] = useState<number>(DEFAULT_LOCATION.depth);
  const [height, setHeight] = useState<number>(DEFAULT_LOCATION.height);
  const [archetype, setArchetype] = useState<BuildingArchetype>("academic_block");
  const [modelUrl, setModelUrl] = useState<string>("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setCode("");
    setName("");
    setCategory("academic");
    setDescription("");
    setCriticality(3);
    setCapacityLabel("");
    setBackupCapacity(0.1);
    setRecoveryHoursBase(4.0);
    setLocX(0);
    setLocZ(0);
    setWidth(6);
    setDepth(5);
    setHeight(4.5);
    setArchetype("academic_block");
    setModelUrl("");
  };

  const loadIntoForm = (comp: InfrastructureComponent) => {
    setEditingId(comp.id);
    setCode(comp.code);
    setName(comp.name);
    setCategory(comp.category);
    setDescription(comp.description);
    setCriticality(comp.criticality);
    setCapacityLabel(comp.capacityLabel);
    setBackupCapacity(comp.backupCapacity);
    setRecoveryHoursBase(comp.recoveryHoursBase);
    setLocX(comp.location.x);
    setLocZ(comp.location.z);
    setWidth(comp.location.width);
    setDepth(comp.location.depth);
    setHeight(comp.location.height);
    setArchetype(comp.location.archetype);
    setModelUrl(comp.location.modelUrl ?? "");
  };

  if (!environment) {
    return (
      <div className="lde-page-wide">
        <div className="lde-panel-box">
          Select or create an environment first to manage infrastructure.
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      category,
      description: description.trim(),
      criticality,
      capacityLabel: capacityLabel.trim(),
      backupCapacity,
      recoveryHoursBase,
      location: {
        x: locX,
        y: 0,
        z: locZ,
        width,
        depth,
        height,
        rotationY: 0,
        archetype,
        modelUrl: modelUrl.trim() || null,
        modelScale: 1,
      },
    };
    try {
      if (editingId) {
        await onUpdateComponent(editingId, payload);
      } else {
        await onCreateComponent(payload);
      }
      resetForm();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save component");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lde-page-wide">
      <div className="lde-page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 600 }}>
            Infrastructure Management (FR-02)
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12px",
              color: "var(--text-warm-grey)",
            }}
          >
            Environment: <strong>{environment.name}</strong> — Changes here
            immediately update the 3D architectural digital twin.
          </p>
        </div>
      </div>

      {error && <div className="lde-error-banner">{error}</div>}

      <div className="lde-grid-2">
        <div className="lde-panel-box" style={{ overflowX: "auto" }}>
          <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
            Infrastructure Components ({components.length})
          </h2>

          <table className="lde-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Category</th>
                <th>Crit</th>
                <th>Backup</th>
                <th>3D Pos</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {components.map((comp) => (
                <tr key={comp.id}>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{comp.code}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{comp.name}</div>
                    <div
                      style={{
                        fontSize: "10.5px",
                        color: "var(--text-stone-grey)",
                      }}
                    >
                      {comp.capacityLabel || "—"}
                    </div>
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                    {comp.category}
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>
                    {comp.criticality}/5
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>
                    {Math.round(comp.backupCapacity * 100)}%
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                    ({comp.location.x}, {comp.location.z})
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="lde-btn-ghost"
                        onClick={() => loadIntoForm(comp)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="lde-btn-danger"
                        onClick={async () => {
                          setBusy(true);
                          setError(null);
                          try {
                            await onDeleteComponent(comp.id);
                            if (editingId === comp.id) resetForm();
                          } catch (err: unknown) {
                            setError(
                              err instanceof Error
                                ? err.message
                                : "Delete failed"
                            );
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form className="lde-panel-box" onSubmit={handleSubmit}>
          <h2 className="lde-panel-title" style={{ marginBottom: "12px" }}>
            {editingId ? "Edit Component" : "Add Infrastructure Component"}
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 2fr",
              gap: "8px",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-code">
                Code
              </label>
              <input
                id="comp-code"
                className="lde-input"
                required
                minLength={2}
                placeholder="PWR-02"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-name">
                Component Name
              </label>
              <input
                id="comp-name"
                className="lde-input"
                required
                minLength={2}
                placeholder="Backup Substation"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-cat">
                Category
              </label>
              <select
                id="comp-cat"
                className="lde-input"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as InfrastructureCategory)
                }
              >
                <option value="power">Power</option>
                <option value="water">Water</option>
                <option value="network">Network</option>
                <option value="academic">Academic</option>
                <option value="medical">Medical</option>
                <option value="hostel">Hostel</option>
                <option value="transport">Transport</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-arch">
                3D Building Archetype
              </label>
              <select
                id="comp-arch"
                className="lde-input"
                value={archetype}
                onChange={(e) =>
                  setArchetype(e.target.value as BuildingArchetype)
                }
              >
                <option value="academic_block">Academic Block</option>
                <option value="substation">Substation</option>
                <option value="water_tower">Water Tower</option>
                <option value="network_hub">Network Hub</option>
                <option value="library">Library</option>
                <option value="medical_clinic">Medical Clinic</option>
                <option value="hostel_wing">Hostel Wing</option>
                <option value="transit_hub">Transit Hub</option>
                <option value="emergency_post">Emergency Post</option>
              </select>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-crit">
                Criticality (1–5)
              </label>
              <input
                id="comp-crit"
                type="number"
                min={1}
                max={5}
                className="lde-input"
                value={criticality}
                onChange={(e) => setCriticality(Number(e.target.value))}
              />
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-backup">
                Backup (0–1)
              </label>
              <input
                id="comp-backup"
                type="number"
                step={0.05}
                min={0}
                max={1}
                className="lde-input"
                value={backupCapacity}
                onChange={(e) => setBackupCapacity(Number(e.target.value))}
              />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-cap">
                Capacity Label
              </label>
              <input
                id="comp-cap"
                className="lde-input"
                placeholder="500 kW"
                value={capacityLabel}
                onChange={(e) => setCapacityLabel(e.target.value)}
              />
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-rec">
                Base Recovery (hrs)
              </label>
              <input
                id="comp-rec"
                type="number"
                min={0.5}
                max={240}
                step={0.5}
                className="lde-input"
                value={recoveryHoursBase}
                onChange={(e) => setRecoveryHoursBase(Number(e.target.value))}
              />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: "6px",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-x">
                X
              </label>
              <input
                id="comp-x"
                type="number"
                step={1}
                className="lde-input"
                value={locX}
                onChange={(e) => setLocX(Number(e.target.value))}
              />
            </div>
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-z">
                Z
              </label>
              <input
                id="comp-z"
                type="number"
                step={1}
                className="lde-input"
                value={locZ}
                onChange={(e) => setLocZ(Number(e.target.value))}
              />
            </div>
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-w">
                W
              </label>
              <input
                id="comp-w"
                type="number"
                min={1}
                step={0.5}
                className="lde-input"
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
              />
            </div>
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-d">
                D
              </label>
              <input
                id="comp-d"
                type="number"
                min={1}
                step={0.5}
                className="lde-input"
                value={depth}
                onChange={(e) => setDepth(Number(e.target.value))}
              />
            </div>
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="comp-h">
                H
              </label>
              <input
                id="comp-h"
                type="number"
                min={1}
                step={0.5}
                className="lde-input"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="lde-form-row">
            <label className="lde-form-label" htmlFor="comp-glb">
              Custom Blender .glb URL (optional)
            </label>
            <input
              id="comp-glb"
              className="lde-input"
              placeholder="/models/your_building.glb"
              value={modelUrl}
              onChange={(e) => setModelUrl(e.target.value)}
            />
          </div>

          <div className="lde-form-row">
            <label className="lde-form-label" htmlFor="comp-desc">
              Description
            </label>
            <textarea
              id="comp-desc"
              className="lde-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
            <button type="submit" className="lde-btn" disabled={busy}>
              {editingId ? "Save Changes" : "Add Component"}
            </button>
            {editingId && (
              <button
                type="button"
                className="lde-btn-ghost"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
