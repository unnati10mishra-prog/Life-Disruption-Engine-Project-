import type {
  DependencyLink,
  EnvironmentSummary,
  InfrastructureComponent,
  SimulationResult,
} from "../types/lde";

/**
 * Generates a clearly labelled Markdown analytical report (SRS FR-10).
 */
export function buildAnalyticalReportMarkdown(params: {
  environment: EnvironmentSummary;
  components: InfrastructureComponent[];
  dependencies: DependencyLink[];
  simulation: SimulationResult;
  baseline?: SimulationResult | null;
}): string {
  const { environment, components, dependencies, simulation, baseline } = params;
  const compById = new Map(components.map((c) => [c.id, c]));
  const target = compById.get(simulation.disruption.targetComponentId);
  const s = simulation.impactSummary;

  const lines: string[] = [
    `# Life Disruption Engine — Analytical Simulation Report`,
    ``,
    `> **HYPOTHETICAL SIMULATION NOTICE:** ${simulation.disclaimer}`,
    `> **Data Classification:** ${environment.isSyntheticSample ? "SYNTHETIC / HYPOTHETICAL SAMPLE DATA" : "CUSTOM MODELED DATA"}`,
    ``,
    `## 1. Environment Details`,
    `- **Environment:** ${environment.name}`,
    `- **Type:** ${environment.environmentType}`,
    `- **Modeled Components:** ${components.length}`,
    `- **Directed Dependencies:** ${dependencies.length}`,
    `- **Simulation Timestamp:** ${simulation.createdAt ?? new Date().toISOString()}`,
    `- **Rule Engine Version:** ${simulation.ruleVersion}`,
    ``,
    `## 2. Hypothetical Disruption Configuration`,
    `- **Scenario Name:** ${simulation.scenarioName}`,
    `- **Event:** ${simulation.disruption.name} (${simulation.disruption.disruptionType})`,
    `- **Target Component:** ${target ? `${target.code} — ${target.name}` : simulation.disruption.targetComponentId}`,
    `- **Initial Severity:** ${Math.round(simulation.disruption.severity * 100)}%`,
    `- **Description:** ${simulation.disruption.description || "N/A"}`,
    ``,
    `## 3. Methodology`,
    ...simulation.methodologyNotes.map((n) => `- ${n}`),
    ``,
    `## 4. Impact Analysis Summary`,
    `- **Overall Impact Score:** ${s.overallImpactScore.toFixed(2)}% (${s.severityBand})`,
    `- **Formula:** \`${s.formulaSummary}\``,
    `- **Affected Components:** ${s.totalAffectedCount} / ${s.totalComponents} (Initial: ${s.initiallyDisruptedCount}, Direct: ${s.directlyAffectedCount}, Indirect: ${s.indirectlyAffectedCount})`,
    `- **Critical Services Affected (Criticality >= 4):** ${
      s.criticalServicesAffected.length > 0
        ? s.criticalServicesAffected.join(", ")
        : "None"
    }`,
    `- **Mitigated by Interventions:** ${s.mitigatedCount}`,
    ``,
    `## 5. Configured Interventions`,
  ];

  if (simulation.interventions.length === 0) {
    lines.push(`- None (Baseline run).`);
  } else {
    for (const iv of simulation.interventions) {
      const ivTarget = compById.get(iv.targetComponentId);
      lines.push(
        `- **${iv.name}** (${iv.interventionType}) on ${
          ivTarget ? `${ivTarget.code} — ${ivTarget.name}` : iv.targetComponentId
        }: +${Math.round(iv.addedBackupCapacity * 100)}% backup buffer`
      );
    }
  }

  if (baseline) {
    const b = baseline.impactSummary;
    const scoreDelta = s.overallImpactScore - b.overallImpactScore;
    const affectedDelta = s.totalAffectedCount - b.totalAffectedCount;
    lines.push(
      ``,
      `## 6. Baseline vs. Intervention Comparison`,
      `- **Baseline Scenario:** ${baseline.scenarioName}`,
      `- **Overall Impact Score:** ${b.overallImpactScore.toFixed(2)}% -> ${s.overallImpactScore.toFixed(2)}% (${scoreDelta >= 0 ? "+" : ""}${scoreDelta.toFixed(2)} pts)`,
      `- **Total Affected:** ${b.totalAffectedCount} -> ${s.totalAffectedCount} (${affectedDelta >= 0 ? "+" : ""}${affectedDelta})`,
      ``
    );
  }

  lines.push(
    ``,
    `## ${baseline ? "7" : "6"}. Affected Infrastructure Breakdown`,
    `| Code | Component | Scope | Hop | Final Level | Status | Rule Explanation |`,
    `| :--- | :--- | :--- | :---: | :---: | :--- | :--- |`
  );

  for (const t of simulation.nodeTraces) {
    lines.push(
      `| ${t.code} | ${t.name} | ${t.effectScope} | ${t.hopDistance ?? "—"} | ${Math.round(t.finalLevel * 100)}% | ${t.finalStatus} | ${t.explanation} |`
    );
  }

  return lines.join("\n");
}
