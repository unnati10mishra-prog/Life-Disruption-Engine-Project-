import type {
  BuildingArchetype,
  DependencyLink,
  DependencyType,
  DisruptionCategory,
  DisruptionConfig,
  EnvironmentSummary,
  EnvironmentType,
  InfrastructureCategory,
  InfrastructureComponent,
  InterventionCategory,
  InterventionConfig,
  Location3D,
  OperationalStatus,
  SimulationHistorySummary,
  SimulationResult,
} from "../types/lde";

interface ApiEnvironment {
  id: string;
  name: string;
  description: string;
  environment_type: EnvironmentType;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
  component_count: number;
  dependency_count: number;
}

interface ApiComponent {
  id: string;
  environment_id: string;
  code: string;
  name: string;
  category: InfrastructureCategory;
  description: string;
  operational_status: OperationalStatus;
  criticality: 1 | 2 | 3 | 4 | 5;
  capacity_label: string;
  backup_capacity: number;
  location_data: Location3D;
}

interface ApiDependency {
  id: string;
  environment_id: string;
  source_id: string;
  dependent_id: string;
  dependency_type: DependencyType;
  dependency_strength: number;
  description: string;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { detail?: string };
      if (typeof body.detail === "string") {
        detail = body.detail;
      }
    } catch {
      // Ignore JSON parse failure on non-JSON error responses
    }
    throw new Error(detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

function mapEnvironment(row: ApiEnvironment): EnvironmentSummary {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    environmentType: row.environment_type,
    isSyntheticSample: row.is_synthetic,
    componentCount: row.component_count,
    dependencyCount: row.dependency_count,
    createdAt: row.created_at,
  };
}

function mapComponent(row: ApiComponent): InfrastructureComponent {
  return {
    id: row.id,
    environmentId: row.environment_id,
    code: row.code,
    name: row.name,
    category: row.category,
    description: row.description,
    status: row.operational_status,
    operationalLevel: row.operational_status === "normal" ? 1.0 : 0.7,
    criticality: row.criticality,
    capacityLabel: row.capacity_label,
    backupCapacity: row.backup_capacity,
    location: {
      x: row.location_data?.x ?? 0,
      y: row.location_data?.y ?? 0,
      z: row.location_data?.z ?? 0,
      width: row.location_data?.width ?? 6,
      depth: row.location_data?.depth ?? 5,
      height: row.location_data?.height ?? 4.5,
      rotationY: row.location_data?.rotationY ?? 0,
      archetype:
        (row.location_data?.archetype as BuildingArchetype | undefined) ??
        "academic_block",
    },
  };
}

function mapDependency(row: ApiDependency): DependencyLink {
  return {
    id: row.id,
    environmentId: row.environment_id,
    sourceId: row.source_id,
    dependentId: row.dependent_id,
    dependencyType: row.dependency_type,
    strength: row.dependency_strength,
    description: row.description,
  };
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch("/api/health");
    return res.ok;
  } catch {
    return false;
  }
}

export async function listEnvironments(): Promise<EnvironmentSummary[]> {
  const rows = await requestJson<ApiEnvironment[]>("/api/environments");
  return rows.map(mapEnvironment);
}

export async function createEnvironment(input: {
  name: string;
  description: string;
  environmentType: EnvironmentType;
  isSyntheticSample: boolean;
}): Promise<EnvironmentSummary> {
  const row = await requestJson<ApiEnvironment>("/api/environments", {
    method: "POST",
    body: JSON.stringify({
      name: input.name,
      description: input.description,
      environment_type: input.environmentType,
      is_synthetic: input.isSyntheticSample,
    }),
  });
  return mapEnvironment(row);
}

export async function updateEnvironment(
  envId: string,
  input: {
    name?: string;
    description?: string;
    environmentType?: EnvironmentType;
  }
): Promise<EnvironmentSummary> {
  const row = await requestJson<ApiEnvironment>(`/api/environments/${envId}`, {
    method: "PATCH",
    body: JSON.stringify({
      name: input.name,
      description: input.description,
      environment_type: input.environmentType,
    }),
  });
  return mapEnvironment(row);
}

export async function deleteEnvironment(envId: string): Promise<void> {
  await requestJson<void>(`/api/environments/${envId}`, { method: "DELETE" });
}

export async function seedSyntheticCampus(): Promise<EnvironmentSummary> {
  const row = await requestJson<ApiEnvironment>(
    "/api/environments/seed-campus",
    { method: "POST" }
  );
  return mapEnvironment(row);
}

export async function seedEnvironmentPreset(
  preset: EnvironmentType
): Promise<EnvironmentSummary> {
  const row = await requestJson<ApiEnvironment>(
    `/api/environments/seed/${preset}`,
    { method: "POST" }
  );
  return mapEnvironment(row);
}

export async function listComponents(
  envId: string
): Promise<InfrastructureComponent[]> {
  const rows = await requestJson<ApiComponent[]>(
    `/api/environments/${envId}/components`
  );
  return rows.map(mapComponent);
}

export async function createComponent(
  envId: string,
  input: {
    code: string;
    name: string;
    category: InfrastructureCategory;
    description: string;
    criticality: number;
    capacityLabel: string;
    backupCapacity: number;
    location: Location3D;
  }
): Promise<InfrastructureComponent> {
  const row = await requestJson<ApiComponent>(
    `/api/environments/${envId}/components`,
    {
      method: "POST",
      body: JSON.stringify({
        code: input.code,
        name: input.name,
        category: input.category,
        description: input.description,
        criticality: input.criticality,
        capacity_label: input.capacityLabel,
        backup_capacity: input.backupCapacity,
        location_data: input.location,
      }),
    }
  );
  return mapComponent(row);
}

export async function updateComponent(
  envId: string,
  compId: string,
  input: {
    code?: string;
    name?: string;
    category?: InfrastructureCategory;
    description?: string;
    criticality?: number;
    capacityLabel?: string;
    backupCapacity?: number;
    location?: Location3D;
  }
): Promise<InfrastructureComponent> {
  const row = await requestJson<ApiComponent>(
    `/api/environments/${envId}/components/${compId}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        code: input.code,
        name: input.name,
        category: input.category,
        description: input.description,
        criticality: input.criticality,
        capacity_label: input.capacityLabel,
        backup_capacity: input.backupCapacity,
        location_data: input.location,
      }),
    }
  );
  return mapComponent(row);
}

export async function deleteComponent(
  envId: string,
  compId: string
): Promise<void> {
  await requestJson<void>(`/api/environments/${envId}/components/${compId}`, {
    method: "DELETE",
  });
}

export async function listDependencies(
  envId: string
): Promise<DependencyLink[]> {
  const rows = await requestJson<ApiDependency[]>(
    `/api/environments/${envId}/dependencies`
  );
  return rows.map(mapDependency);
}

export async function createDependency(
  envId: string,
  input: {
    sourceId: string;
    dependentId: string;
    dependencyType: DependencyType;
    strength: number;
    description: string;
  }
): Promise<DependencyLink> {
  const row = await requestJson<ApiDependency>(
    `/api/environments/${envId}/dependencies`,
    {
      method: "POST",
      body: JSON.stringify({
        source_id: input.sourceId,
        dependent_id: input.dependentId,
        dependency_type: input.dependencyType,
        dependency_strength: input.strength,
        description: input.description,
      }),
    }
  );
  return mapDependency(row);
}

export async function updateDependency(
  envId: string,
  depId: string,
  input: {
    dependencyType?: DependencyType;
    strength?: number;
    description?: string;
  }
): Promise<DependencyLink> {
  const row = await requestJson<ApiDependency>(
    `/api/environments/${envId}/dependencies/${depId}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        dependency_type: input.dependencyType,
        dependency_strength: input.strength,
        description: input.description,
      }),
    }
  );
  return mapDependency(row);
}

export async function deleteDependency(
  envId: string,
  depId: string
): Promise<void> {
  await requestJson<void>(`/api/environments/${envId}/dependencies/${depId}`, {
    method: "DELETE",
  });
}

interface ApiSimulationResult {
  simulation_id?: string | null;
  created_at?: string | null;
  baseline_simulation_id?: string | null;
  rule_version: string;
  is_hypothetical: boolean;
  disclaimer: string;
  scenario_name: string;
  environment_id: string;
  disruption: {
    name: string;
    target_component_id: string;
    disruption_type: DisruptionCategory;
    severity: number;
    start_step: number;
    duration_hours: number | null;
    description: string;
  };
  interventions: {
    id: string;
    name: string;
    target_component_id: string;
    intervention_type: InterventionCategory;
    added_backup_capacity: number;
    notes: string;
  }[];
  steps: {
    step_index: number;
    label: string;
    changed_component_ids: string[];
    states: {
      component_id: string;
      code: string;
      name: string;
      category: InfrastructureCategory;
      operational_level: number;
      status: OperationalStatus;
      hop_distance: number | null;
      mitigated_by_intervention: boolean;
    }[];
  }[];
  node_traces: {
    component_id: string;
    code: string;
    name: string;
    category: InfrastructureCategory;
    criticality: number;
    hop_distance: number | null;
    effect_scope: "initial" | "direct" | "indirect" | "unaffected" | "mitigated";
    initial_level: number;
    final_level: number;
    loss: number;
    final_status: OperationalStatus;
    raw_incoming_stress: number;
    base_backup_capacity: number;
    intervention_backup_capacity: number;
    effective_backup_capacity: number;
    net_stress: number;
    weighted_impact_contribution: number;
    mitigated_by_intervention: boolean;
    contributing_sources: string[];
    explanation: string;
  }[];
  impact_summary: {
    total_components: number;
    initially_disrupted_count: number;
    directly_affected_count: number;
    indirectly_affected_count: number;
    total_affected_count: number;
    mitigated_count: number;
    critical_services_affected: string[];
    weighted_loss: number;
    max_possible_weight: number;
    overall_impact_score: number;
    severity_band: string;
    formula_summary: string;
  };
  methodology_notes: string[];
}

export function mapSimulationResult(raw: ApiSimulationResult): SimulationResult {
  return {
    simulationId: raw.simulation_id ?? null,
    createdAt: raw.created_at ?? null,
    baselineSimulationId: raw.baseline_simulation_id ?? null,
    ruleVersion: raw.rule_version,
    isHypothetical: raw.is_hypothetical,
    disclaimer: raw.disclaimer,
    scenarioName: raw.scenario_name,
    environmentId: raw.environment_id,
    disruption: {
      name: raw.disruption.name,
      targetComponentId: raw.disruption.target_component_id,
      disruptionType: raw.disruption.disruption_type,
      severity: raw.disruption.severity,
      startStep: raw.disruption.start_step,
      durationHours: raw.disruption.duration_hours,
      description: raw.disruption.description,
    },
    interventions: raw.interventions.map((iv) => ({
      id: iv.id,
      name: iv.name,
      targetComponentId: iv.target_component_id,
      interventionType: iv.intervention_type,
      addedBackupCapacity: iv.added_backup_capacity,
      notes: iv.notes,
    })),
    steps: raw.steps.map((step) => ({
      stepIndex: step.step_index,
      label: step.label,
      changedComponentIds: step.changed_component_ids,
      states: step.states.map((st) => ({
        componentId: st.component_id,
        code: st.code,
        name: st.name,
        category: st.category,
        operationalLevel: st.operational_level,
        status: st.status,
        hopDistance: st.hop_distance,
        mitigatedByIntervention: st.mitigated_by_intervention,
      })),
    })),
    nodeTraces: raw.node_traces.map((t) => ({
      componentId: t.component_id,
      code: t.code,
      name: t.name,
      category: t.category,
      criticality: t.criticality,
      hopDistance: t.hop_distance,
      effectScope: t.effect_scope,
      initialLevel: t.initial_level,
      finalLevel: t.final_level,
      loss: t.loss,
      finalStatus: t.final_status,
      rawIncomingStress: t.raw_incoming_stress,
      baseBackupCapacity: t.base_backup_capacity,
      interventionBackupCapacity: t.intervention_backup_capacity,
      effectiveBackupCapacity: t.effective_backup_capacity,
      netStress: t.net_stress,
      weightedImpactContribution: t.weighted_impact_contribution,
      mitigatedByIntervention: t.mitigated_by_intervention,
      contributingSources: t.contributing_sources,
      explanation: t.explanation,
    })),
    impactSummary: {
      totalComponents: raw.impact_summary.total_components,
      initiallyDisruptedCount: raw.impact_summary.initially_disrupted_count,
      directlyAffectedCount: raw.impact_summary.directly_affected_count,
      indirectlyAffectedCount: raw.impact_summary.indirectly_affected_count,
      totalAffectedCount: raw.impact_summary.total_affected_count,
      mitigatedCount: raw.impact_summary.mitigated_count,
      criticalServicesAffected: raw.impact_summary.critical_services_affected,
      weightedLoss: raw.impact_summary.weighted_loss,
      maxPossibleWeight: raw.impact_summary.max_possible_weight,
      overallImpactScore: raw.impact_summary.overall_impact_score,
      severityBand: raw.impact_summary.severity_band,
      formulaSummary: raw.impact_summary.formula_summary,
    },
    methodologyNotes: raw.methodology_notes,
  };
}

export async function runSimulation(
  envId: string,
  input: {
    scenarioName: string;
    disruption: DisruptionConfig;
    interventions?: InterventionConfig[];
    save?: boolean;
    baselineSimulationId?: string | null;
  }
): Promise<SimulationResult> {
  const raw = await requestJson<ApiSimulationResult>(
    `/api/environments/${envId}/simulate`,
    {
      method: "POST",
      body: JSON.stringify({
        scenario_name: input.scenarioName,
        disruption: {
          name: input.disruption.name,
          target_component_id: input.disruption.targetComponentId,
          disruption_type: input.disruption.disruptionType,
          severity: input.disruption.severity,
          start_step: input.disruption.startStep ?? 0,
          duration_hours: input.disruption.durationHours ?? null,
          description: input.disruption.description ?? "",
        },
        interventions: (input.interventions ?? []).map((iv) => ({
          id: iv.id,
          name: iv.name,
          target_component_id: iv.targetComponentId,
          intervention_type: iv.interventionType,
          added_backup_capacity: iv.addedBackupCapacity,
          notes: iv.notes ?? "",
        })),
        save: input.save ?? true,
        baseline_simulation_id: input.baselineSimulationId ?? null,
      }),
    }
  );
  return mapSimulationResult(raw);
}

interface ApiSimulationHistorySummary {
  id: string;
  environment_id: string;
  scenario_name: string;
  rule_version: string;
  baseline_simulation_id: string | null;
  disruption_name: string;
  severity: number;
  intervention_count: number;
  overall_impact_score: number;
  total_affected_count: number;
  total_components: number;
  created_at: string;
}

export async function listSimulations(
  envId: string
): Promise<SimulationHistorySummary[]> {
  const rows = await requestJson<ApiSimulationHistorySummary[]>(
    `/api/environments/${envId}/simulations`
  );
  return rows.map((r) => ({
    id: r.id,
    environmentId: r.environment_id,
    scenarioName: r.scenario_name,
    ruleVersion: r.rule_version,
    baselineSimulationId: r.baseline_simulation_id,
    disruptionName: r.disruption_name,
    severity: r.severity,
    interventionCount: r.intervention_count,
    overallImpactScore: r.overall_impact_score,
    totalAffectedCount: r.total_affected_count,
    totalComponents: r.total_components,
    createdAt: r.created_at,
  }));
}

export async function getSavedSimulation(
  simId: string
): Promise<SimulationResult> {
  const raw = await requestJson<ApiSimulationResult>(
    `/api/simulations/${simId}`
  );
  return mapSimulationResult(raw);
}

export async function deleteSavedSimulation(simId: string): Promise<void> {
  await requestJson<void>(`/api/simulations/${simId}`, { method: "DELETE" });
}
