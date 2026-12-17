/**
 * Core TypeScript domain types for Life Disruption Engine (LDE).
 * These mirror the SRS Section 9 data model and support multi-environment digital twins.
 */

export type ScreenId =
  | "overview"
  | "workspace"
  | "environments"
  | "infrastructure"
  | "dependencies"
  | "disruption"
  | "simulation"
  | "impact"
  | "comparison"
  | "history";

export type EnvironmentType =
  | "university_campus"
  | "hospital"
  | "city"
  | "industrial";

export type InfrastructureCategory =
  | "power"
  | "water"
  | "network"
  | "academic"
  | "medical"
  | "hostel"
  | "transport"
  | "emergency";

export type OperationalStatus = "normal" | "warning" | "disrupted" | "recovered";

export type BuildingArchetype =
  | "substation"
  | "water_tower"
  | "network_hub"
  | "academic_block"
  | "library"
  | "hostel_wing"
  | "medical_clinic"
  | "transit_hub"
  | "emergency_post";

export type DependencyType =
  | "power_supply"
  | "water_supply"
  | "data_link"
  | "physical_access"
  | "operational";

export interface Location3D {
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotationY?: number;
  archetype: BuildingArchetype;
  modelUrl?: string | null;
  modelScale?: number;
}

export interface InfrastructureComponent {
  id: string;
  environmentId: string;
  name: string;
  code: string;
  category: InfrastructureCategory;
  description: string;
  status: OperationalStatus;
  operationalLevel: number; // 0.0 to 1.0
  criticality: 1 | 2 | 3 | 4 | 5;
  capacityLabel: string;
  backupCapacity: number; // 0.0 to 1.0
  recoveryHoursBase: number;
  location: Location3D;
}

export interface DependencyLink {
  id: string;
  environmentId?: string;
  sourceId: string;
  dependentId: string;
  dependencyType: DependencyType;
  strength: number; // 0.0 to 1.0
  description: string;
}

export interface EnvironmentSummary {
  id: string;
  name: string;
  environmentType: EnvironmentType;
  description: string;
  isSyntheticSample: boolean;
  componentCount?: number;
  dependencyCount?: number;
  createdAt?: string;
}

export type DisruptionCategory =
  | "power_outage"
  | "water_shortage"
  | "network_failure"
  | "equipment_fault"
  | "physical_access"
  | "weather_stress";

export type InterventionCategory =
  | "backup_power"
  | "alternative_water"
  | "backup_connectivity"
  | "extra_storage"
  | "alternate_transport";

export interface DisruptionConfig {
  name: string;
  targetComponentId: string;
  disruptionType: DisruptionCategory;
  severity: number;
  startStep?: number;
  durationHours?: number | null;
  description?: string;
}

export interface InterventionConfig {
  id: string;
  name: string;
  targetComponentId: string;
  interventionType: InterventionCategory;
  addedBackupCapacity: number;
  notes?: string;
}

export interface NodeStepState {
  componentId: string;
  code: string;
  name: string;
  category: InfrastructureCategory;
  operationalLevel: number;
  status: OperationalStatus;
  hopDistance: number | null;
  mitigatedByIntervention: boolean;
}

export interface SimulationStep {
  stepIndex: number;
  label: string;
  changedComponentIds: string[];
  states: NodeStepState[];
}

export interface RecoveryTimelinePoint {
  hour: number;
  recoveredCount: number;
  affectedRemainingCount: number;
  operationalScore: number;
}

export interface NodeImpactTrace {
  componentId: string;
  code: string;
  name: string;
  category: InfrastructureCategory;
  criticality: number;
  hopDistance: number | null;
  effectScope: "initial" | "direct" | "indirect" | "unaffected" | "mitigated";
  initialLevel: number;
  finalLevel: number;
  loss: number;
  finalStatus: OperationalStatus;
  rawIncomingStress: number;
  baseBackupCapacity: number;
  interventionBackupCapacity: number;
  effectiveBackupCapacity: number;
  netStress: number;
  weightedImpactContribution: number;
  estimatedRecoveryHours: number;
  mitigatedByIntervention: boolean;
  contributingSources: string[];
  explanation: string;
}

export interface ImpactSummary {
  totalComponents: number;
  initiallyDisruptedCount: number;
  directlyAffectedCount: number;
  indirectlyAffectedCount: number;
  totalAffectedCount: number;
  mitigatedCount: number;
  criticalServicesAffected: string[];
  weightedLoss: number;
  maxPossibleWeight: number;
  overallImpactScore: number;
  severityBand: string;
  estimatedFullRecoveryHours: number;
  formulaSummary: string;
}

export interface SimulationResult {
  simulationId?: string | null;
  createdAt?: string | null;
  baselineSimulationId?: string | null;
  ruleVersion: string;
  isHypothetical: boolean;
  disclaimer: string;
  scenarioName: string;
  environmentId: string;
  disruption: DisruptionConfig;
  disruptions: DisruptionConfig[];
  interventions: InterventionConfig[];
  steps: SimulationStep[];
  nodeTraces: NodeImpactTrace[];
  impactSummary: ImpactSummary;
  recoveryTimeline: RecoveryTimelinePoint[];
  methodologyNotes: string[];
}

export type UserRole = "admin" | "analyst" | "decision_maker";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  mfaEnabled: boolean;
  isActive: boolean;
  createdAt: string;
}

export type LoginOutcome =
  | { kind: "authenticated"; user: AuthUser }
  | { kind: "mfa_required"; challengeToken: string; user: AuthUser };

export interface MfaSetupPayload {
  secret: string;
  otpauthUri: string;
  qrSvgDataUri: string;
}

export interface SimulationHistorySummary {
  id: string;
  environmentId: string;
  scenarioName: string;
  ruleVersion: string;
  baselineSimulationId: string | null;
  disruptionName: string;
  severity: number;
  interventionCount: number;
  overallImpactScore: number;
  totalAffectedCount: number;
  totalComponents: number;
  createdAt: string;
}
