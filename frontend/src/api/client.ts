import type {
  BuildingArchetype,
  DependencyLink,
  DependencyType,
  EnvironmentSummary,
  EnvironmentType,
  InfrastructureCategory,
  InfrastructureComponent,
  Location3D,
  OperationalStatus,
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
