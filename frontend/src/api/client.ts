import type {
  AuthUser,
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
  LoginOutcome,
  MfaSetupPayload,
  OperationalStatus,
  RecoveryTimelinePoint,
  SimulationHistorySummary,
  SimulationResult,
  UserRole,
} from "../types/lde";

const TOKEN_STORAGE_KEY = "lde_auth_token";
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export function getAuthToken(): string | null {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string): void {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearAuthToken(): void {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
}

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
  recovery_hours_base?: number;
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
  const token = getAuthToken();
  const authHeader: Record<string, string> = token
    ? { Authorization: `Bearer ${token}` }
    : {};

  const res = await fetch(apiUrl(url), {
    headers: {
      "Content-Type": "application/json",
      ...authHeader,
      ...(init?.headers ?? {}),
    },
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
    recoveryHoursBase: row.recovery_hours_base ?? 4.0,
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
      modelUrl: row.location_data?.modelUrl ?? null,
      modelScale: row.location_data?.modelScale ?? 1.0,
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
    const res = await fetch(apiUrl("/api/health"));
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
    recoveryHoursBase?: number;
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
        recovery_hours_base: input.recoveryHoursBase ?? 4.0,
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
    recoveryHoursBase?: number;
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
        recovery_hours_base: input.recoveryHoursBase,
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

interface ApiDisruptionPayload {
  name: string;
  target_component_id: string;
  disruption_type: DisruptionCategory;
  severity: number;
  start_step: number;
  duration_hours: number | null;
  description: string;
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
  disruption: ApiDisruptionPayload;
  disruptions?: ApiDisruptionPayload[];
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
    estimated_recovery_hours?: number;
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
    estimated_full_recovery_hours?: number;
    formula_summary: string;
  };
  recovery_timeline?: {
    hour: number;
    recovered_count: number;
    affected_remaining_count: number;
    operational_score: number;
  }[];
  methodology_notes: string[];
}

function mapDisruption(d: ApiDisruptionPayload): DisruptionConfig {
  return {
    name: d.name,
    targetComponentId: d.target_component_id,
    disruptionType: d.disruption_type,
    severity: d.severity,
    startStep: d.start_step,
    durationHours: d.duration_hours,
    description: d.description,
  };
}

export function mapSimulationResult(raw: ApiSimulationResult): SimulationResult {
  const mappedPrimary = mapDisruption(raw.disruption);
  const mappedList =
    raw.disruptions && raw.disruptions.length > 0
      ? raw.disruptions.map(mapDisruption)
      : [mappedPrimary];

  const mappedTimeline: RecoveryTimelinePoint[] = (
    raw.recovery_timeline ?? []
  ).map((pt) => ({
    hour: pt.hour,
    recoveredCount: pt.recovered_count,
    affectedRemainingCount: pt.affected_remaining_count,
    operationalScore: pt.operational_score,
  }));

  return {
    simulationId: raw.simulation_id ?? null,
    createdAt: raw.created_at ?? null,
    baselineSimulationId: raw.baseline_simulation_id ?? null,
    ruleVersion: raw.rule_version,
    isHypothetical: raw.is_hypothetical,
    disclaimer: raw.disclaimer,
    scenarioName: raw.scenario_name,
    environmentId: raw.environment_id,
    disruption: mappedPrimary,
    disruptions: mappedList,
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
      estimatedRecoveryHours: t.estimated_recovery_hours ?? 0,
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
      estimatedFullRecoveryHours:
        raw.impact_summary.estimated_full_recovery_hours ?? 0,
      formulaSummary: raw.impact_summary.formula_summary,
    },
    recoveryTimeline: mappedTimeline,
    methodologyNotes: raw.methodology_notes,
  };
}

export async function runSimulation(
  envId: string,
  input: {
    scenarioName: string;
    disruption?: DisruptionConfig;
    disruptions?: DisruptionConfig[];
    interventions?: InterventionConfig[];
    save?: boolean;
    baselineSimulationId?: string | null;
  }
): Promise<SimulationResult> {
  const disruptionList =
    input.disruptions && input.disruptions.length > 0
      ? input.disruptions
      : input.disruption
        ? [input.disruption]
        : [];

  const serializeDisruption = (d: DisruptionConfig) => ({
    name: d.name,
    target_component_id: d.targetComponentId,
    disruption_type: d.disruptionType,
    severity: d.severity,
    start_step: d.startStep ?? 0,
    duration_hours: d.durationHours ?? null,
    description: d.description ?? "",
  });

  const raw = await requestJson<ApiSimulationResult>(
    `/api/environments/${envId}/simulate`,
    {
      method: "POST",
      body: JSON.stringify({
        scenario_name: input.scenarioName,
        disruptions: disruptionList.map(serializeDisruption),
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

// --- Authentication & Role Management (v2.0 Phase C) ---

interface ApiUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  mfa_enabled?: boolean;
  is_active: boolean;
  created_at: string;
}

interface ApiAuthResponse {
  access_token?: string | null;
  mfa_required?: boolean;
  mfa_challenge_token?: string | null;
  token_type: string;
  user: ApiUser;
}

function mapUser(u: ApiUser): AuthUser {
  return {
    id: u.id,
    email: u.email,
    fullName: u.full_name,
    role: u.role,
    mfaEnabled: Boolean(u.mfa_enabled),
    isActive: u.is_active,
    createdAt: u.created_at,
  };
}

export async function loginUser(
  email: string,
  password: string
): Promise<LoginOutcome> {
  const res = await requestJson<ApiAuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  const user = mapUser(res.user);
  if (res.mfa_required && res.mfa_challenge_token) {
    return {
      kind: "mfa_required",
      challengeToken: res.mfa_challenge_token,
      user,
    };
  }
  if (!res.access_token) {
    throw new Error("Server did not issue an access token.");
  }
  setAuthToken(res.access_token);
  return { kind: "authenticated", user };
}

export async function verifyMfaLogin(
  challengeToken: string,
  code: string
): Promise<AuthUser> {
  const res = await requestJson<ApiAuthResponse>("/api/auth/mfa/verify", {
    method: "POST",
    body: JSON.stringify({ mfa_challenge_token: challengeToken, code }),
  });
  if (!res.access_token) {
    throw new Error("MFA verification did not issue an access token.");
  }
  setAuthToken(res.access_token);
  return mapUser(res.user);
}

export async function setupMfa(): Promise<MfaSetupPayload> {
  const res = await requestJson<{
    secret: string;
    otpauth_uri: string;
    qr_svg_data_uri: string;
  }>("/api/auth/mfa/setup", { method: "POST" });
  return {
    secret: res.secret,
    otpauthUri: res.otpauth_uri,
    qrSvgDataUri: res.qr_svg_data_uri,
  };
}

export async function enableMfa(code: string): Promise<AuthUser> {
  const user = await requestJson<ApiUser>("/api/auth/mfa/enable", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  return mapUser(user);
}

export async function disableMfa(password: string): Promise<AuthUser> {
  const user = await requestJson<ApiUser>("/api/auth/mfa/disable", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
  return mapUser(user);
}

export async function registerUser(input: {
  email: string;
  fullName: string;
  password: string;
  role: "analyst" | "decision_maker";
}): Promise<AuthUser> {
  const res = await requestJson<ApiAuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      full_name: input.fullName,
      password: input.password,
      role: input.role,
    }),
  });
  if (!res.access_token) {
    throw new Error("Registration did not return an access token.");
  }
  setAuthToken(res.access_token);
  return mapUser(res.user);
}

export async function getCurrentUser(): Promise<AuthUser> {
  const user = await requestJson<ApiUser>("/api/auth/me");
  return mapUser(user);
}

export async function listUsers(): Promise<AuthUser[]> {
  const rows = await requestJson<ApiUser[]>("/api/users");
  return rows.map(mapUser);
}

export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<AuthUser> {
  const row = await requestJson<ApiUser>(`/api/users/${userId}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
  return mapUser(row);
}
