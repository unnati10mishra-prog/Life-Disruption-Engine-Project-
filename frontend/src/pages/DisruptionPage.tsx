import { useState } from "react";
import type {
  DisruptionCategory,
  DisruptionConfig,
  EnvironmentSummary,
  InfrastructureComponent,
} from "../types/lde";

interface DisruptionPageProps {
  environment: EnvironmentSummary | null;
  components: InfrastructureComponent[];
  initialDraft: DisruptionConfig | null;
  onRunDisruption: (
    scenarioName: string,
    disruption: DisruptionConfig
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTarget) return;
    setBusy(true);
    setError(null);
    const parsedDuration =
      durationHours.trim() === "" ? null : Number(durationHours);

    try {
      await onRunDisruption(scenarioName.trim() || "Hypothetical Scenario", {
        name: disruptionName.trim(),
        targetComponentId: effectiveTarget,
        disruptionType: category,
        severity,
        startStep: 0,
        durationHours:
          parsedDuration && parsedDuration > 0 ? parsedDuration : null,
        description: description.trim(),
      });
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
          <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 600 }}>
            Disruption Configuration (FR-04)
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12px",
              color: "var(--text-warm-grey)",
            }}
          >
            Environment: <strong>{environment.name}</strong> — Configure a
            controlled hypothetical event to test cascading infrastructure
            behavior.
          </p>
        </div>
      </div>

      <div
        className="lde-panel-box"
        style={{
          borderColor: "var(--status-warning)",
          backgroundColor: "rgba(184, 135, 61, 0.08)",
          fontSize: "12px",
          color: "var(--text-ivory)",
        }}
      >
        <strong>HYPOTHETICAL SIMULATION NOTICE:</strong> Any disruption
        configured here is an exploratory model scenario—not a verified
        real-world incident or sensor alert.
      </div>

      {error && <div className="lde-error-banner">{error}</div>}

      <form
        className="lde-panel-box"
        style={{ maxWidth: "720px" }}
        onSubmit={handleSubmit}
      >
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
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
          <button
            type="submit"
            className="lde-btn"
            disabled={busy || components.length === 0}
          >
            {busy ? "Running Simulation..." : "Run Cascading Simulation & View 3D"}
          </button>
        </div>
      </form>
    </div>
  );
}
