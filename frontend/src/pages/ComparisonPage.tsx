import { useEffect, useMemo, useState } from "react";
import type {
  InfrastructureComponent,
  InterventionCategory,
  InterventionConfig,
  ScreenId,
  SimulationHistorySummary,
  SimulationResult,
} from "../types/lde";
import * as api from "../api/client";
import { RecoveryTimelineChart } from "../components/charts/RecoveryTimelineChart";

interface ComparisonPageProps {
  environmentId: string | null;
  components: InfrastructureComponent[];
  history: SimulationHistorySummary[];
  activeSimulation: SimulationResult | null;
  onRunInterventionFromBaseline: (
    baseline: SimulationResult,
    interventions: InterventionConfig[]
  ) => Promise<SimulationResult>;
  onNavigate: (screen: ScreenId) => void;
}

export function ComparisonPage({
  environmentId,
  components,
  history,
  activeSimulation,
  onRunInterventionFromBaseline,
  onNavigate,
}: ComparisonPageProps) {
  const [baselineId, setBaselineId] = useState<string>("");
  const [candidateId, setCandidateId] = useState<string>("");
  const [baselineRun, setBaselineRun] = useState<SimulationResult | null>(null);
  const [candidateRun, setCandidateRun] = useState<SimulationResult | null>(null);

  // Quick intervention builder right on the comparison page
  const [ivTargetId, setIvTargetId] = useState<string>("");
  const [ivName, setIvName] = useState("Emergency Backup Generator");
  const [ivType, setIvType] = useState<InterventionCategory>("backup_power");
  const [ivCapacity, setIvCapacity] = useState<number>(0.45);
  const [stagedInterventions, setStagedInterventions] = useState<
    InterventionConfig[]
  >([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-select sensible default baseline & intervention runs from history
  useEffect(() => {
    if (history.length === 0) return;
    const defaultBase =
      history.find((h) => h.interventionCount === 0)?.id ??
      history[history.length - 1].id;
    const defaultCand =
      history.find((h) => h.interventionCount > 0)?.id ??
      activeSimulation?.simulationId ??
      history[0].id;

    setBaselineId((prev) =>
      prev && history.some((h) => h.id === prev) ? prev : defaultBase
    );
    setCandidateId((prev) =>
      prev && history.some((h) => h.id === prev) ? prev : defaultCand
    );
  }, [history, activeSimulation]);

  useEffect(() => {
    if (!baselineId) {
      setBaselineRun(activeSimulation);
      return;
    }
    api
      .getSavedSimulation(baselineId)
      .then(setBaselineRun)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load baseline")
      );
  }, [baselineId, activeSimulation]);

  useEffect(() => {
    if (!candidateId) {
      setCandidateRun(null);
      return;
    }
    api
      .getSavedSimulation(candidateId)
      .then(setCandidateRun)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load comparison")
      );
  }, [candidateId]);

  const effectiveIvTarget =
    ivTargetId || components[1]?.id || components[0]?.id || "";
  const compById = useMemo(
    () => new Map(components.map((c) => [c.id, c])),
    [components]
  );

  if (!environmentId || history.length === 0) {
    return (
      <div className="lde-page-wide">
        <div className="lde-panel-box" style={{ maxWidth: "680px" }}>
          <h1 style={{ margin: "0 0 8px 0", fontSize: "18px" }}>
            Scenario Comparison (FR-08)
          </h1>
          <p
            style={{
              margin: "0 0 16px 0",
              fontSize: "13px",
              color: "var(--text-warm-grey)",
            }}
          >
            Run and save at least one baseline disruption simulation first, then
            apply interventions here to compare Before vs. After outcomes.
          </p>
          <button
            type="button"
            className="lde-btn"
            onClick={() => onNavigate("disruption")}
          >
            Configure Baseline Disruption
          </button>
        </div>
      </div>
    );
  }

  const handleApplyAndCompare = async () => {
    if (!baselineRun || stagedInterventions.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await onRunInterventionFromBaseline(
        baselineRun,
        stagedInterventions
      );
      if (saved.simulationId) {
        setCandidateId(saved.simulationId);
      }
      setCandidateRun(saved);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to rerun scenario");
    } finally {
      setBusy(false);
    }
  };

  const baseSum = baselineRun?.impactSummary;
  const candSum = candidateRun?.impactSummary;
  const baseTraces = new Map(
    (baselineRun?.nodeTraces ?? []).map((t) => [t.componentId, t])
  );

  return (
    <div className="lde-page-wide">
      <div className="lde-page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 600 }}>
            Scenario Comparison — Baseline vs. Intervention (FR-08)
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12px",
              color: "var(--text-warm-grey)",
            }}
          >
            Compare how hypothetical mitigation measures reduce cascading
            infrastructure degradation.
          </p>
        </div>
      </div>

      {error && <div className="lde-error-banner">{error}</div>}

      {/* Selector & Quick Intervention Rerun */}
      <div className="lde-grid-2">
        <div className="lde-panel-box">
          <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
            Select Scenarios to Compare
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="cmp-base">
                Baseline Scenario
              </label>
              <select
                id="cmp-base"
                className="lde-input"
                value={baselineId}
                onChange={(e) => setBaselineId(e.target.value)}
              >
                {history.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.scenarioName} ({h.overallImpactScore.toFixed(1)}%)
                  </option>
                ))}
              </select>
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="cmp-cand">
                Intervention / Comparison Scenario
              </label>
              <select
                id="cmp-cand"
                className="lde-input"
                value={candidateId}
                onChange={(e) => setCandidateId(e.target.value)}
              >
                {history.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.scenarioName} ({h.overallImpactScore.toFixed(1)}%)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {baseSum && candSum && (
            <div style={{ marginTop: "12px" }}>
              <ComparisonBar
                label="Baseline Overall Impact"
                value={baseSum.overallImpactScore}
                color="var(--status-warning)"
              />
              <ComparisonBar
                label="Comparison Overall Impact"
                value={candSum.overallImpactScore}
                color="var(--status-recovered)"
              />
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  color: "var(--text-ivory)",
                  marginTop: "10px",
                }}
              >
                Score Delta:{" "}
                {(
                  candSum.overallImpactScore - baseSum.overallImpactScore
                ).toFixed(2)}{" "}
                pts · Affected Delta:{" "}
                {candSum.totalAffectedCount - baseSum.totalAffectedCount} assets
                · Recovery Delta:{" "}
                {(
                  candSum.estimatedFullRecoveryHours -
                  baseSum.estimatedFullRecoveryHours
                ).toFixed(1)}
                h
              </div>
            </div>
          )}
        </div>

        <div className="lde-panel-box">
          <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
            Test New Intervention on Selected Baseline
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="cmp-iv-target">
                Target Asset
              </label>
              <select
                id="cmp-iv-target"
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

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="cmp-iv-type">
                Type
              </label>
              <select
                id="cmp-iv-type"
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
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.3fr 1fr",
              gap: "8px",
              alignItems: "center",
            }}
          >
            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="cmp-iv-name">
                Measure Name
              </label>
              <input
                id="cmp-iv-name"
                className="lde-input"
                value={ivName}
                onChange={(e) => setIvName(e.target.value)}
              />
            </div>

            <div className="lde-form-row">
              <label className="lde-form-label" htmlFor="cmp-iv-cap">
                Buffer: +{Math.round(ivCapacity * 100)}%
              </label>
              <input
                id="cmp-iv-cap"
                type="range"
                min={0.05}
                max={1.0}
                step={0.05}
                value={ivCapacity}
                onChange={(e) => setIvCapacity(Number(e.target.value))}
              />
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
            <button
              type="button"
              className="lde-btn-ghost"
              onClick={() => {
                if (!effectiveIvTarget || !ivName.trim()) return;
                setStagedInterventions((prev) => [
                  ...prev,
                  {
                    id: `iv-${Date.now()}-${prev.length + 1}`,
                    name: ivName.trim(),
                    targetComponentId: effectiveIvTarget,
                    interventionType: ivType,
                    addedBackupCapacity: ivCapacity,
                  },
                ]);
              }}
            >
              + Stage Intervention
            </button>
            <button
              type="button"
              className="lde-btn"
              disabled={busy || !baselineRun || stagedInterventions.length === 0}
              onClick={handleApplyAndCompare}
            >
              {busy
                ? "Rerunning..."
                : `Apply & Rerun (${stagedInterventions.length})`}
            </button>
          </div>

          {stagedInterventions.map((iv) => (
            <div
              key={iv.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "11px",
                fontFamily: "var(--font-mono)",
                color: "var(--text-warm-grey)",
                padding: "3px 0",
              }}
            >
              <span>
                {compById.get(iv.targetComponentId)?.code}: {iv.name} (+
                {Math.round(iv.addedBackupCapacity * 100)}%)
              </span>
              <button
                type="button"
                className="lde-btn-ghost"
                style={{ padding: "1px 6px" }}
                onClick={() =>
                  setStagedInterventions((prev) =>
                    prev.filter((i) => i.id !== iv.id)
                  )
                }
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Recovery Curve Comparison (v2.0) */}
      {baselineRun && candidateRun && baselineRun.recoveryTimeline.length > 0 && (
        <div className="lde-panel-box">
          <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
            Recovery Timeline Comparison (Hours to Full Restoration)
          </h2>
          <RecoveryTimelineChart
            primaryLabel={`Baseline: ${baselineRun.scenarioName} (${baselineRun.impactSummary.estimatedFullRecoveryHours.toFixed(1)}h)`}
            primaryPoints={baselineRun.recoveryTimeline}
            comparisonLabel={`Comparison: ${candidateRun.scenarioName} (${candidateRun.impactSummary.estimatedFullRecoveryHours.toFixed(1)}h)`}
            comparisonPoints={candidateRun.recoveryTimeline}
          />
        </div>
      )}

      {/* Component Delta Table */}
      {baselineRun && candidateRun && (
        <div className="lde-panel-box" style={{ overflowX: "auto" }}>
          <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
            Component-Level Comparison
          </h2>
          <table className="lde-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Component</th>
                <th>Baseline Level</th>
                <th>Comparison Level</th>
                <th>Improvement</th>
                <th>Status Transition</th>
              </tr>
            </thead>
            <tbody>
              {candidateRun.nodeTraces.map((cand) => {
                const base = baseTraces.get(cand.componentId);
                const baseLvl = base ? base.finalLevel : 1.0;
                const deltaPct = Math.round((cand.finalLevel - baseLvl) * 100);
                return (
                  <tr key={cand.componentId}>
                    <td style={{ fontFamily: "var(--font-mono)" }}>
                      {cand.code}
                    </td>
                    <td>{cand.name}</td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>
                      {Math.round(baseLvl * 100)}%
                    </td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>
                      {Math.round(cand.finalLevel * 100)}%
                    </td>
                    <td
                      style={{
                        fontFamily: "var(--font-mono)",
                        color:
                          deltaPct > 0
                            ? "var(--status-recovered)"
                            : "var(--text-stone-grey)",
                      }}
                    >
                      {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}
                    </td>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                      {(base?.finalStatus ?? "normal").toUpperCase()} →{" "}
                      {cand.finalStatus.toUpperCase()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ComparisonBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div style={{ marginBottom: "8px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: "11px",
          fontFamily: "var(--font-mono)",
          color: "var(--text-warm-grey)",
          marginBottom: "3px",
        }}
      >
        <span>{label}</span>
        <span>{value.toFixed(2)}%</span>
      </div>
      <div
        style={{
          height: "8px",
          backgroundColor: "var(--bg-charcoal)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${Math.min(100, Math.max(0, value))}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}
