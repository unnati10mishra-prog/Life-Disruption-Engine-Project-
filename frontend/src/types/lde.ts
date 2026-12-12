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
