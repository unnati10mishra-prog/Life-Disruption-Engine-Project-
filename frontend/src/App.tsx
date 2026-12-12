import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  DependencyLink,
  DependencyType,
  EnvironmentSummary,
  EnvironmentType,
  InfrastructureCategory,
  InfrastructureComponent,
  Location3D,
  OperationalStatus,
  ScreenId,
} from "./types/lde";
import * as api from "./api/client";
import { TopBar } from "./components/layout/TopBar";
import { LeftSidebar } from "./components/layout/LeftSidebar";
import { RightInspector } from "./components/layout/RightInspector";
import { BottomBar } from "./components/layout/BottomBar";
import { PlaceholderScreen } from "./components/layout/PlaceholderScreen";
import { OverviewPage } from "./pages/OverviewPage";
import { EnvironmentsPage } from "./pages/EnvironmentsPage";
import { InfrastructurePage } from "./pages/InfrastructurePage";
import { DependenciesPage } from "./pages/DependenciesPage";
import {
  CampusScene3D,
  type CameraPreset,
} from "./scene3d/CampusScene3D";

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>("workspace");
  const [environments, setEnvironments] = useState<EnvironmentSummary[]>([]);
  const [activeEnvId, setActiveEnvId] = useState<string | null>(null);
  const [components, setComponents] = useState<InfrastructureComponent[]>([]);
  const [dependencies, setDependencies] = useState<DependencyLink[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<
    InfrastructureCategory | "all"
  >("all");

  // 3D viewport controls
  const [showLabels, setShowLabels] = useState(false);
  const [showDependencies, setShowDependencies] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [cameraPresetRequest, setCameraPresetRequest] = useState<{
    preset: CameraPreset;
    nonce: number;
  } | null>(null);

  const [backendHealthy, setBackendHealthy] = useState<boolean | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadEnvironments = useCallback(async (preferredId?: string | null) => {
    const envs = await api.listEnvironments();
    setEnvironments(envs);
    setActiveEnvId((prev) => {
      const target = preferredId ?? prev;
      if (target && envs.some((e) => e.id === target)) return target;
      return envs[0]?.id ?? null;
    });
  }, []);

  const loadEnvironmentAssets = useCallback(async (envId: string) => {
    const [comps, deps] = await Promise.all([
      api.listComponents(envId),
      api.listDependencies(envId),
    ]);
    setComponents(comps);
    setDependencies(deps);
    setSelectedId((prev) =>
      prev && comps.some((c) => c.id === prev) ? prev : (comps[0]?.id ?? null)
    );
  }, []);

  // Initial load: check backend health + fetch persisted environments
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const healthy = await api.checkHealth();
      if (cancelled) return;
      setBackendHealthy(healthy);
      if (!healthy) {
        setApiError(
          "Backend API is offline. Start FastAPI with uvicorn app.main:app --reload."
        );
        return;
      }
      try {
        await loadEnvironments();
        setApiError(null);
      } catch (err: unknown) {
        if (!cancelled) {
          setApiError(
            err instanceof Error ? err.message : "Failed to load environments"
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadEnvironments]);

  // Reload components & dependencies whenever active environment changes
  useEffect(() => {
    if (!activeEnvId) {
      setComponents([]);
      setDependencies([]);
      setSelectedId(null);
      return;
    }
    loadEnvironmentAssets(activeEnvId).catch((err: unknown) => {
      setApiError(
        err instanceof Error ? err.message : "Failed to load environment assets"
      );
    });
  }, [activeEnvId, loadEnvironmentAssets]);

  const activeEnvironment = useMemo(
    () => environments.find((e) => e.id === activeEnvId) ?? null,
    [environments, activeEnvId]
  );

  const selectedComponent = useMemo(
    () => components.find((c) => c.id === selectedId) ?? null,
    [components, selectedId]
  );

  const affectedCount = useMemo(
    () =>
      components.filter(
        (c) => c.status === "warning" || c.status === "disrupted"
      ).length,
    [components]
  );

  const handlePreviewStatusChange = (id: string, status: OperationalStatus) => {
    setComponents((prev) =>
      prev.map((comp) => (comp.id === id ? { ...comp, status } : comp))
    );
  };

  const handleResetStatuses = () => {
    if (activeEnvId) {
      void loadEnvironmentAssets(activeEnvId);
    }
  };

  const triggerCameraPreset = (preset: CameraPreset) => {
    setCameraPresetRequest((prev) => ({
      preset,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  };

  // --- CRUD handlers wired to backend ---
  const handleCreateEnvironment = async (input: {
    name: string;
    description: string;
    environmentType: EnvironmentType;
    isSyntheticSample: boolean;
  }) => {
    const created = await api.createEnvironment(input);
    await loadEnvironments(created.id);
  };

  const handleUpdateEnvironment = async (
    id: string,
    input: {
      name: string;
      description: string;
      environmentType: EnvironmentType;
    }
  ) => {
    await api.updateEnvironment(id, input);
    await loadEnvironments(id);
  };

  const handleDeleteEnvironment = async (id: string) => {
    await api.deleteEnvironment(id);
    await loadEnvironments(activeEnvId === id ? null : activeEnvId);
  };

  const handleSeedCampus = async () => {
    const seeded = await api.seedSyntheticCampus();
    await loadEnvironments(seeded.id);
    setActiveScreen("workspace");
  };

  const handleCreateComponent = async (input: {
    code: string;
    name: string;
    category: InfrastructureCategory;
    description: string;
    criticality: number;
    capacityLabel: string;
    backupCapacity: number;
    location: Location3D;
  }) => {
    if (!activeEnvId) return;
    await api.createComponent(activeEnvId, input);
    await Promise.all([
      loadEnvironmentAssets(activeEnvId),
      loadEnvironments(activeEnvId),
    ]);
  };

  const handleUpdateComponent = async (
    compId: string,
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
  ) => {
    if (!activeEnvId) return;
    await api.updateComponent(activeEnvId, compId, input);
    await loadEnvironmentAssets(activeEnvId);
  };

  const handleDeleteComponent = async (compId: string) => {
    if (!activeEnvId) return;
    await api.deleteComponent(activeEnvId, compId);
    await Promise.all([
      loadEnvironmentAssets(activeEnvId),
      loadEnvironments(activeEnvId),
    ]);
  };

  const handleCreateDependency = async (input: {
    sourceId: string;
    dependentId: string;
    dependencyType: DependencyType;
    strength: number;
    description: string;
  }) => {
    if (!activeEnvId) return;
    await api.createDependency(activeEnvId, input);
    await Promise.all([
      loadEnvironmentAssets(activeEnvId),
      loadEnvironments(activeEnvId),
    ]);
  };

  const handleDeleteDependency = async (depId: string) => {
    if (!activeEnvId) return;
    await api.deleteDependency(activeEnvId, depId);
    await Promise.all([
      loadEnvironmentAssets(activeEnvId),
      loadEnvironments(activeEnvId),
    ]);
  };

  return (
    <div className="lde-shell">
      <TopBar
        environments={environments}
        activeEnvironmentId={activeEnvId}
        onSelectEnvironment={setActiveEnvId}
        activeScreen={activeScreen}
        onSelectScreen={setActiveScreen}
        backendHealthy={backendHealthy}
      />

      {apiError && (
        <div
          className="lde-error-banner"
          style={{ borderRadius: 0, borderLeft: 0, borderRight: 0 }}
        >
          {apiError}
        </div>
      )}

      {activeScreen === "workspace" ? (
        <>
          <div className="lde-main-area">
            <LeftSidebar
              components={components}
              selectedId={selectedId}
              searchQuery={searchQuery}
              activeCategory={activeCategory}
              onSearchChange={setSearchQuery}
              onCategoryChange={setActiveCategory}
              onSelectComponent={setSelectedId}
            />

            <main className="lde-viewport-center">
              <div className="lde-hud-overlay-top">
                <div className="lde-hud-group">
                  <button
                    type="button"
                    className="lde-btn-ghost"
                    onClick={() => triggerCameraPreset("overview")}
                  >
                    Overview
                  </button>
                  <button
                    type="button"
                    className="lde-btn-ghost"
                    onClick={() => triggerCameraPreset("top_down")}
                  >
                    Top-Down Plan
                  </button>
                  <button
                    type="button"
                    className="lde-btn-ghost"
                    onClick={() => triggerCameraPreset("reset")}
                  >
                    Reset View
                  </button>
                </div>

                <div className="lde-hud-group">
                  <button
                    type="button"
                    className={`lde-btn-ghost ${showLabels ? "is-active" : ""}`}
                    style={{
                      color: showLabels
                        ? "var(--text-ivory)"
                        : "var(--text-stone-grey)",
                    }}
                    onClick={() => setShowLabels((v) => !v)}
                  >
                    Labels: {showLabels ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    className={`lde-btn-ghost ${showDependencies ? "is-active" : ""}`}
                    style={{
                      color: showDependencies
                        ? "var(--text-ivory)"
                        : "var(--text-stone-grey)",
                    }}
                    onClick={() => setShowDependencies((v) => !v)}
                  >
                    Dependencies: {showDependencies ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    className={`lde-btn-ghost ${showGrid ? "is-active" : ""}`}
                    style={{
                      color: showGrid
                        ? "var(--text-ivory)"
                        : "var(--text-stone-grey)",
                    }}
                    onClick={() => setShowGrid((v) => !v)}
                  >
                    Grid: {showGrid ? "ON" : "OFF"}
                  </button>
                </div>
              </div>

              <CampusScene3D
                components={components}
                dependencies={dependencies}
                selectedId={selectedId}
                showLabels={showLabels}
                showDependencies={showDependencies}
                showGrid={showGrid}
                cameraPresetRequest={cameraPresetRequest}
                onSelectComponent={setSelectedId}
              />

              <div className="lde-hud-legend">
                <span className="lde-legend-item">
                  <span className="status-dot status-normal" /> Normal
                </span>
                <span className="lde-legend-item">
                  <span className="status-dot status-warning" /> Warning
                </span>
                <span className="lde-legend-item">
                  <span className="status-dot status-disrupted" /> Disrupted
                </span>
                <span className="lde-legend-item">
                  <span className="status-dot status-recovered" /> Mitigated
                </span>
              </div>
            </main>

            <RightInspector
              component={selectedComponent}
              allComponents={components}
              dependencies={dependencies}
              onPreviewStatusChange={handlePreviewStatusChange}
            />
          </div>

          <BottomBar
            selectedComponent={selectedComponent}
            affectedCount={affectedCount}
            totalCount={components.length}
            onResetStatuses={handleResetStatuses}
            onGoToSimulation={() => setActiveScreen("simulation")}
          />
        </>
      ) : activeScreen === "overview" ? (
        <OverviewPage
          environments={environments}
          activeEnvironment={activeEnvironment}
          componentCount={components.length}
          dependencyCount={dependencies.length}
          onSelectEnvironment={setActiveEnvId}
          onNavigate={setActiveScreen}
        />
      ) : activeScreen === "environments" ? (
        <EnvironmentsPage
          environments={environments}
          activeEnvironmentId={activeEnvId}
          onSelectEnvironment={(id) => {
            setActiveEnvId(id);
            setActiveScreen("workspace");
          }}
          onCreateEnvironment={handleCreateEnvironment}
          onUpdateEnvironment={handleUpdateEnvironment}
          onDeleteEnvironment={handleDeleteEnvironment}
          onSeedCampus={handleSeedCampus}
        />
      ) : activeScreen === "infrastructure" ? (
        <InfrastructurePage
          environment={activeEnvironment}
          components={components}
          onCreateComponent={handleCreateComponent}
          onUpdateComponent={handleUpdateComponent}
          onDeleteComponent={handleDeleteComponent}
        />
      ) : activeScreen === "dependencies" ? (
        <DependenciesPage
          environment={activeEnvironment}
          components={components}
          dependencies={dependencies}
          onCreateDependency={handleCreateDependency}
          onDeleteDependency={handleDeleteDependency}
        />
      ) : (
        <PlaceholderScreen
          screenId={activeScreen}
          environment={
            activeEnvironment ?? {
              id: "none",
              name: "No Environment Selected",
              environmentType: "university_campus",
              description: "",
              isSyntheticSample: true,
            }
          }
          componentCount={components.length}
          dependencyCount={dependencies.length}
          onOpenWorkspace={() => setActiveScreen("workspace")}
        />
      )}
    </div>
  );
}
