import { useState } from "react";
import type {
  DisruptionCategory,
  DisruptionConfig,
  EnvironmentSummary,
  InfrastructureComponent,
  InterventionCategory,
  InterventionConfig,
} from "../types/lde";

interface DisruptionPageProps {
  environment: EnvironmentSummary | null;
  components: InfrastructureComponent[];
  initialDraft: DisruptionConfig | null;
  onRunDisruption: (
    scenarioName: string,
    disruptions: DisruptionConfig[],
    interventions: InterventionConfig[]
  ) => Promise<void>;
}

export function DisruptionPage({
  environment,
  components,
  initialDraft,
  onRunDisruption,
}: DisruptionPageProps) {
  const [scenarioName, setScenarioName] = useState("Campus Baseline Disruption");
  const [disruptionName, setDisruptionName] = useState(
    initialDraft?.name ?? "Primary Utility Outage"
  );
  const [targetId, setTargetId] = useState(
    initialDraft?.targetComponentId ?? ""
  );
  const [category, setCategory] = useState<DisruptionCategory>(
    initialDraft?.disruptionType ?? "power_outage"
  );
  const [severity, setSeverity] = useState<number>(
    initialDraft?.severity ?? 0.85
  );
  const [durationHours, setDurationHours] = useState<string>("6");
  const [description, setDescription] = useState(
    initialDraft?.description ??
      "Hypothetical equipment failure used to evaluate downstream service dependencies."
  );

  // Additional simultaneous disruptions (v2.0)
  const [extraDisruptions, setExtraDisruptions] = useState<DisruptionConfig[]>(
    []
  );

  // Optional interventions (FR-07)
  const [interventions, setInterventions] = useState<InterventionConfig[]>([]);
  const [ivName, setIvName] = useState("Backup Generator / Buffer");
  const [ivTargetId, setIvTargetId] = useState("");
  const [ivType, setIvType] = useState<InterventionCategory>("backup_power");
  const [ivCapacity, setIvCapacity] = useState<number>(0.4);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!environment) {
    return (
      <div className="lde-page-wide">
        <div className="lde-panel-box">
          Select or create an environment before configuring a disruption.
        </div>
      </div>
    );
  }

  const effectiveTarget = targetId || components[0]?.id || "";
  const effectiveIvTarget =
    ivTargetId || components[1]?.id || components[0]?.id || "";
  const compById = new Map(components.map((c) => [c.id, c]));

  const buildCurrentDisruption = (): DisruptionConfig => {
    const parsedDuration =
      durationHours.trim() === "" ? null : Number(durationHours);
    return {
      name: disruptionName.trim(),
      targetComponentId: effectiveTarget,
      disruptionType: category,
      severity,
      startStep: 0,
      durationHours:
        parsedDuration && parsedDuration > 0 ? parsedDuration : null,
      description: description.trim(),
    };
  };

  const handleStageAdditionalDisruption = () => {
    if (!effectiveTarget || !disruptionName.trim()) return;
    setExtraDisruptions((prev) => [...prev, buildCurrentDisruption()]);
  };

  const handleAddIntervention = () => {
    if (!effectiveIvTarget || !ivName.trim()) return;
    setInterventions((prev) => [
      ...prev,
      {
        id: `iv-${Date.now()}-${prev.length + 1}`,
        name: ivName.trim(),
        targetComponentId: effectiveIvTarget,
        interventionType: ivType,
        addedBackupCapacity: ivCapacity,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTarget) return;
    setBusy(true);
    setError(null);

    const allDisruptions =
      extraDisruptions.length > 0
        ? extraDisruptions
        : [buildCurrentDisruption()];

    try {
      await onRunDisruption(
        scenarioName.trim() || "Hypothetical Scenario",
        allDisruptions,
        interventions
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to run simulation"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lde-page-wide">
      <div className="lde-page-header">
        <div>
          <div className="lde-page-eyebrow">
            FR-04 / FR-07 · Multi-Disruption & Intervention Setup
          </div>
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>
            Disruption & Intervention Configuration
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12px",
              color: "var(--text-warm-grey)",
            }}
          >
            Environment: <strong>{environment.name}</strong> — Configure one or
            multiple simultaneous hypothetical disruptions and optional mitigation
            measures.
          </p>
        </div>
      </div>

      <div
        className="lde-panel-box"
        style={{
          borderColor: "var(--status-warning)",
          backgroundColor: "rgba(194, 142, 66, 0.08)",
          fontSize: "12px",
          color: "var(--text-ivory)",
        }}
      >
        <strong>HYPOTHETICAL SIMULATION NOTICE:</strong> Any disruption
        configured here is an exploratory model scenario—not a verified
        real-world incident or sensor alert.
      </div>

      {error && <div className="lde-error-banner">{error}</div>}

      <div className="lde-grid-2">
        <form className="lde-panel-box" onSubmit={handleSubmit}>
          <h2 className="lde-panel-title" style={{ marginBottom: "12px" }}>
            Disruption Event Parameters
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="sim-scenario-name">
                Scenario Name
              </label>
              <input
                id="sim-scenario-name"
                className="lde-input"
                required
                minLength={2}
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
              />
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="sim-disruption-name">
                Disruption Event Name
              </label>
              <input
                id="sim-disruption-name"
                className="lde-input"
                required
                minLength={2}
                value={disruptionName}
                onChange={(e) => setDisruptionName(e.target.value)}
              />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.4fr 1fr",
              gap: "12px",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="sim-target">
                Target Component
              </label>
              <select
                id="sim-target"
                className="lde-input"
                value={effectiveTarget}
                onChange={(e) => setTargetId(e.target.value)}
              >
                {components.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name} ({c.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="sim-category">
                Disruption Category
              </label>
              <select
                id="sim-category"
                className="lde-input"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as DisruptionCategory)
                }
              >
                <option value="power_outage">Power Outage</option>
                <option value="water_shortage">Water Shortage</option>
                <option value="network_failure">Network Failure</option>
                <option value="equipment_fault">Equipment Fault</option>
                <option value="physical_access">Physical Access</option>
                <option value="weather_stress">Weather Stress</option>
              </select>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.5fr 1fr",
              gap: "12px",
              alignItems: "center",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="sim-severity">
                Initial Severity: {Math.round(severity * 100)}% loss
              </label>
              <input
                id="sim-severity"
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={severity}
                onChange={(e) => setSeverity(Number(e.target.value))}
              />
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="sim-duration">
                Optional Duration (Hours)
              </label>
              <input
                id="sim-duration"
                type="number"
                min={0.5}
                step={0.5}
                className="lde-input"
                value={durationHours}
                onChange={(e) => setDurationHours(e.target.value)}
              />
            </div>
          </div>

          <div className="lde-form-row">
            <label className="lde-form-label" htmlFor="sim-desc">
              Scenario Description & Assumptions
            </label>
            <textarea
              id="sim-desc"
              className="lde-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              marginTop: "10px",
              marginBottom: extraDisruptions.length > 0 ? "12px" : "0",
            }}
          >
            <button
              type="button"
              className="lde-btn-ghost"
              onClick={handleStageAdditionalDisruption}
            >
              + Stage Simultaneous Disruption
            </button>
            <button
              type="submit"
              className="lde-btn"
              disabled={busy || components.length === 0}
            >
              {busy
                ? "Running & Saving..."
                : `Run & Save Simulation (${Math.max(1, extraDisruptions.length)} disruption${extraDisruptions.length > 1 ? "s" : ""}, ${interventions.length} interventions)`}
            </button>
          </div>

          {extraDisruptions.length > 0 && (
            <div
              style={{
                borderTop: "1px solid var(--border-subtle)",
                paddingTop: "10px",
              }}
            >
              <div
                style={{
                  fontSize: "10.5px",
                  fontFamily: "var(--font-mono)",
                  color: "var(--accent-brass)",
                  marginBottom: "6px",
                }}
              >
                STAGED SIMULTANEOUS DISRUPTIONS ({extraDisruptions.length})
              </div>
              {extraDisruptions.map((d, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "6px 8px",
                    marginBottom: "4px",
                    backgroundColor: "var(--bg-obsidian)",
                    border: "1px solid var(--border-subtle)",
                    fontSize: "11.5px",
                  }}
                >
                  <span>
                    <strong>{compById.get(d.targetComponentId)?.code}</strong>:{" "}
                    {d.name} ({Math.round(d.severity * 100)}%)
                  </span>
                  <button
                    type="button"
                    className="lde-btn-danger"
                    onClick={() =>
                      setExtraDisruptions((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>

        <div className="lde-panel-box">
          <h2 className="lde-panel-title" style={{ marginBottom: "12px" }}>
            Optional Interventions (FR-07)
          </h2>

          <div className="lde-form-row">
            <label className="lde-form-label" htmlFor="iv-name">
              Intervention Measure
            </label>
            <input
              id="iv-name"
              className="lde-input"
              value={ivName}
              onChange={(e) => setIvName(e.target.value)}
            />
          </div>

          <div className="lde-form-row">
            <label className="lde-form-label" htmlFor="iv-target">
              Target Component
            </label>
            <select
              id="iv-target"
              className="lde-input"
              value={effectiveIvTarget}
              onChange={(e) => setIvTargetId(e.target.value)}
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
              <label className="lde-form-label" htmlFor="iv-type">
                Intervention Type
              </label>
              <select
                id="iv-type"
                className="lde-input"
                value={ivType}
                onChange={(e) =>
                  setIvType(e.target.value as InterventionCategory)
                }
              >
                <option value="backup_power">Backup Power</option>
                <option value="alternative_water">Alternative Water</option>
                <option value="backup_connectivity">Backup Connectivity</option>
                <option value="extra_storage">Extra Storage</option>
                <option value="alternate_transport">Alternate Transport</option>
              </select>
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="iv-cap">
                Added Buffer: +{Math.round(ivCapacity * 100)}%
              </label>
              <input
                id="iv-cap"
                type="range"
                min={0.05}
                max={1.0}
                step={0.05}
                value={ivCapacity}
                onChange={(e) => setIvCapacity(Number(e.target.value))}
              />
            </div>
          </div>

          <button
            type="button"
            className="lde-btn-ghost"
            onClick={handleAddIntervention}
          >
            + Add Intervention to Run
          </button>

          <div style={{ marginTop: "14px" }}>
            {interventions.length === 0 ? (
              <div style={{ fontSize: "11.5px", color: "var(--text-stone-grey)" }}>
                No interventions attached (this run will serve as a clean
                Baseline).
              </div>
            ) : (
              interventions.map((iv) => {
                const target = compById.get(iv.targetComponentId);
                return (
                  <div
                    key={iv.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "6px 8px",
                      marginBottom: "6px",
                      backgroundColor: "var(--bg-navy-grey)",
                      border: "1px solid var(--border-subtle)",
                      fontSize: "11.5px",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 500 }}>{iv.name}</div>
                      <div
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "10.5px",
                          color: "var(--text-stone-grey)",
                        }}
                      >
                        {target?.code ?? "?"} · +{Math.round(iv.addedBackupCapacity * 100)}% buffer
                      </div>
                    </div>
                    <button
                      type="button"
                      className="lde-btn-danger"
                      onClick={() =>
                        setInterventions((prev) =>
                          prev.filter((item) => item.id !== iv.id)
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
