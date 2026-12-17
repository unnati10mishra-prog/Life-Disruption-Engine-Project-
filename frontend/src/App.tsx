import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  AuthUser,
  DependencyLink,
  DependencyType,
  DisruptionConfig,
  EnvironmentSummary,
  EnvironmentType,
  InfrastructureCategory,
  InfrastructureComponent,
  InterventionConfig,
  Location3D,
  OperationalStatus,
  ScreenId,
  SimulationHistorySummary,
  SimulationResult,
} from "./types/lde";
import * as api from "./api/client";
import { TopBar } from "./components/layout/TopBar";
import { LeftSidebar } from "./components/layout/LeftSidebar";
import { RightInspector } from "./components/layout/RightInspector";
import { BottomBar } from "./components/layout/BottomBar";
import { OverviewPage } from "./pages/OverviewPage";
import { EnvironmentsPage } from "./pages/EnvironmentsPage";
import { InfrastructurePage } from "./pages/InfrastructurePage";
import { DependenciesPage } from "./pages/DependenciesPage";
import { DisruptionPage } from "./pages/DisruptionPage";
import { SimulationPage } from "./pages/SimulationPage";
import { ImpactPage } from "./pages/ImpactPage";
import { ComparisonPage } from "./pages/ComparisonPage";
import { HistoryPage } from "./pages/HistoryPage";
import { LoginPage } from "./pages/LoginPage";
import { MfaSecurityModal } from "./components/modals/MfaSecurityModal";
import {
  CampusScene3D,
  type CameraPreset,
} from "./scene3d/CampusScene3D";
import { CompassBadge } from "./components/icons/ArchIcons";

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [showMfaModal, setShowMfaModal] = useState<boolean>(false);

  const [activeScreen, setActiveScreen] = useState<ScreenId>("workspace");
  const [environments, setEnvironments] = useState<EnvironmentSummary[]>([]);
  const [activeEnvId, setActiveEnvId] = useState<string | null>(null);
  const [components, setComponents] = useState<InfrastructureComponent[]>([]);
  const [dependencies, setDependencies] = useState<DependencyLink[]>([]);
  const [history, setHistory] = useState<SimulationHistorySummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<
    InfrastructureCategory | "all"
  >("all");

  // Active simulation state
  const [activeSimulation, setActiveSimulation] =
    useState<SimulationResult | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isPlayingCascade, setIsPlayingCascade] = useState<boolean>(false);

  // 3D viewport controls
  const [showLabels, setShowLabels] = useState(false);
  const [showDependencies, setShowDependencies] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [editLayoutMode, setEditLayoutMode] = useState(false);
  const [transformMode, setTransformMode] = useState<"translate" | "rotate">(
    "translate"
  );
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
    const [comps, deps, sims] = await Promise.all([
      api.listComponents(envId),
      api.listDependencies(envId),
      api.listSimulations(envId),
    ]);
    setComponents(comps);
    setDependencies(deps);
    setHistory(sims);

    // Default initial selection to the most connected upstream hub (e.g., PWR-01)
    const outCounts = new Map<string, number>();
    for (const d of deps) {
      outCounts.set(d.sourceId, (outCounts.get(d.sourceId) ?? 0) + 1);
    }
    const primaryHub =
      [...comps].sort(
        (a, b) => (outCounts.get(b.id) ?? 0) - (outCounts.get(a.id) ?? 0)
      )[0] ?? comps[0];

    setSelectedId((prev) =>
      prev && comps.some((c) => c.id === prev) ? prev : (primaryHub?.id ?? null)
    );
  }, []);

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
        setAuthChecked(true);
        return;
      }

      const token = api.getAuthToken();
      if (!token) {
        setAuthChecked(true);
        return;
      }

      try {
        const user = await api.getCurrentUser();
        if (cancelled) return;
        setCurrentUser(user);
        await loadEnvironments();
        setApiError(null);
      } catch {
        api.clearAuthToken();
        if (!cancelled) setCurrentUser(null);
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadEnvironments]);

  useEffect(() => {
    setActiveSimulation(null);
    setActiveStepIndex(0);
    setIsPlayingCascade(false);
    if (!currentUser || !activeEnvId) {
      setComponents([]);
      setDependencies([]);
      setHistory([]);
      setSelectedId(null);
      return;
    }
    loadEnvironmentAssets(activeEnvId).catch((err: unknown) => {
      setApiError(
        err instanceof Error ? err.message : "Failed to load environment assets"
      );
    });
  }, [currentUser, activeEnvId, loadEnvironmentAssets]);

  // Auto-playback timer for cascading simulation steps
  useEffect(() => {
    if (!isPlayingCascade || !activeSimulation) return;
    const stepCount = activeSimulation.steps.length;
    if (stepCount <= 1) {
      setIsPlayingCascade(false);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveStepIndex((prev) => {
        if (prev + 1 >= stepCount) {
          setIsPlayingCascade(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1250);
    return () => window.clearInterval(timer);
  }, [isPlayingCascade, activeSimulation]);

  const handleTogglePlayCascade = () => {
    if (!activeSimulation) return;
    if (!isPlayingCascade && activeStepIndex >= activeSimulation.steps.length - 1) {
      setActiveStepIndex(0);
    }
    setIsPlayingCascade((v) => !v);
  };

  const activeEnvironment = useMemo(
    () => environments.find((e) => e.id === activeEnvId) ?? null,
    [environments, activeEnvId]
  );

  // Project active simulation step statuses onto the 3D & sidebar components
  const displayedComponents = useMemo(() => {
    if (!activeSimulation) return components;
    const step =
      activeSimulation.steps[activeStepIndex] ??
      activeSimulation.steps[activeSimulation.steps.length - 1];
    if (!step) return components;
    const stateMap = new Map(step.states.map((s) => [s.componentId, s]));
    return components.map((comp) => {
      const st = stateMap.get(comp.id);
      if (!st) return comp;
      return {
        ...comp,
        status: st.status,
        operationalLevel: st.operationalLevel,
      };
    });
  }, [components, activeSimulation, activeStepIndex]);

  const selectedComponent = useMemo(
    () => displayedComponents.find((c) => c.id === selectedId) ?? null,
    [displayedComponents, selectedId]
  );

  const selectedTrace = useMemo(() => {
    if (!activeSimulation || !selectedId) return null;
    return (
      activeSimulation.nodeTraces.find((t) => t.componentId === selectedId) ??
      null
    );
  }, [activeSimulation, selectedId]);

  const affectedCount = useMemo(
    () =>
      displayedComponents.filter(
        (c) => c.status === "warning" || c.status === "disrupted"
      ).length,
    [displayedComponents]
  );

  const handlePreviewStatusChange = (id: string, status: OperationalStatus) => {
    setComponents((prev) =>
      prev.map((comp) => (comp.id === id ? { ...comp, status } : comp))
    );
  };

  const handleClearSimulation = () => {
    setIsPlayingCascade(false);
    setActiveSimulation(null);
    setActiveStepIndex(0);
    if (activeEnvId) {
      void loadEnvironmentAssets(activeEnvId);
    }
  };

  const handleRunDisruption = async (
    scenarioName: string,
    disruptions: DisruptionConfig[],
    interventions: InterventionConfig[]
  ) => {
    if (!activeEnvId || disruptions.length === 0) return;
    const result = await api.runSimulation(activeEnvId, {
      scenarioName,
      disruptions,
      interventions,
      save: true,
    });
    setActiveSimulation(result);
    setActiveStepIndex(0);
    setIsPlayingCascade(result.steps.length > 1);
    setSelectedId(disruptions[0].targetComponentId);
    const sims = await api.listSimulations(activeEnvId);
    setHistory(sims);
    setActiveScreen("workspace");
  };

  const handleRunInterventionFromBaseline = async (
    baseline: SimulationResult,
    interventions: InterventionConfig[]
  ): Promise<SimulationResult> => {
    if (!activeEnvId) {
      throw new Error("No active environment selected.");
    }
    const result = await api.runSimulation(activeEnvId, {
      scenarioName: `${baseline.scenarioName} — With Interventions`,
      disruptions:
        baseline.disruptions.length > 0
          ? baseline.disruptions
          : [baseline.disruption],
      interventions,
      save: true,
      baselineSimulationId: baseline.simulationId ?? null,
    });
    setActiveSimulation(result);
    setActiveStepIndex(result.steps.length - 1);
    const sims = await api.listSimulations(activeEnvId);
    setHistory(sims);
    return result;
  };

  const handleReopenSimulation = async (simId: string) => {
    const sim = await api.getSavedSimulation(simId);
    setActiveSimulation(sim);
    setActiveStepIndex(sim.steps.length - 1);
    setSelectedId(sim.disruption.targetComponentId);
    setActiveScreen("workspace");
  };

  const handleDeleteSimulation = async (simId: string) => {
    await api.deleteSavedSimulation(simId);
    if (activeSimulation?.simulationId === simId) {
      setActiveSimulation(null);
      setActiveStepIndex(0);
    }
    if (activeEnvId) {
      const sims = await api.listSimulations(activeEnvId);
      setHistory(sims);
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

  const handleSeedPreset = async (preset: EnvironmentType) => {
    const seeded = await api.seedEnvironmentPreset(preset);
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
    recoveryHoursBase: number;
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
      recoveryHoursBase: number;
      location: Location3D;
    }
  ) => {
    if (!activeEnvId) return;
    await api.updateComponent(activeEnvId, compId, input);
    await loadEnvironmentAssets(activeEnvId);
  };

  const handleSaveLocation = async (compId: string, nextLocation: Location3D) => {
    if (!activeEnvId) return;
    const updated = await api.updateComponent(activeEnvId, compId, {
      location: nextLocation,
    });
    setComponents((prev) =>
      prev.map((c) => (c.id === compId ? updated : c))
    );
  };

  const handleTransformCommit = (
    compId: string,
    x: number,
    z: number,
    rotationY: number
  ) => {
    const existing = components.find((c) => c.id === compId);
    if (!existing) return;
    void handleSaveLocation(compId, {
      ...existing.location,
      x,
      z,
      rotationY,
    });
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

  const handleLogout = () => {
    api.clearAuthToken();
    setCurrentUser(null);
    setEnvironments([]);
    setActiveEnvId(null);
    setActiveSimulation(null);
    setEditLayoutMode(false);
  };

  const handleAuthenticated = (user: AuthUser) => {
    setCurrentUser(user);
    setApiError(null);
    if (user.role !== "admin") {
      setEditLayoutMode(false);
    }
    void loadEnvironments();
  };

  if (!authChecked) {
    return (
      <div
        className="lde-shell"
        style={{ display: "grid", placeItems: "center", fontSize: "13px", color: "var(--text-warm-grey)" }}
      >
        Initializing Life Disruption Engine...
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage onAuthenticated={handleAuthenticated} />;
  }

  const canEditModel = currentUser.role === "admin";

  return (
    <div className="lde-shell">
      <TopBar
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenMfaModal={() => setShowMfaModal(true)}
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
              components={displayedComponents}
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
                  <CompassBadge />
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
                  {canEditModel && (
                    <button
                      type="button"
                      className={`lde-btn-ghost ${editLayoutMode ? "is-active" : ""}`}
                      onClick={() => setEditLayoutMode((v) => !v)}
                    >
                      Edit 3D Layout: {editLayoutMode ? "ON" : "OFF"}
                    </button>
                  )}
                  {canEditModel && editLayoutMode && (
                    <button
                      type="button"
                      className="lde-btn-ghost is-active"
                      onClick={() =>
                        setTransformMode((m) =>
                          m === "translate" ? "rotate" : "translate"
                        )
                      }
                    >
                      Gizmo: {transformMode === "translate" ? "Move" : "Rotate"}
                    </button>
                  )}
                </div>
              </div>

              <CampusScene3D
                components={displayedComponents}
                dependencies={dependencies}
                selectedId={selectedId}
                showLabels={showLabels}
                showDependencies={showDependencies}
                showGrid={showGrid}
                editLayoutMode={editLayoutMode}
                transformMode={transformMode}
                cameraPresetRequest={cameraPresetRequest}
                onSelectComponent={setSelectedId}
                onTransformCommit={handleTransformCommit}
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

              {activeSimulation && (
                <div className="lde-hud-scenario-card">
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "10px",
                      color: "var(--accent-brass)",
                      letterSpacing: "0.06em",
                    }}
                  >
                    ACTIVE SIMULATION · STEP {activeStepIndex}
                  </div>
                  <div
                    style={{
                      fontSize: "12.5px",
                      fontWeight: 600,
                      margin: "3px 0 6px 0",
                    }}
                  >
                    {activeSimulation.scenarioName}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontFamily: "var(--font-mono)",
                      fontSize: "11px",
                      color: "var(--text-warm-grey)",
                    }}
                  >
                    <span>
                      Impact:{" "}
                      <strong style={{ color: "var(--text-ivory)" }}>
                        {activeSimulation.impactSummary.overallImpactScore.toFixed(
                          1
                        )}
                        %
                      </strong>
                    </span>
                    <span>
                      Affected:{" "}
                      <strong style={{ color: "var(--text-ivory)" }}>
                        {activeSimulation.impactSummary.totalAffectedCount}/
                        {activeSimulation.impactSummary.totalComponents}
                      </strong>
                    </span>
                  </div>
                </div>
              )}
            </main>

            <RightInspector
              component={selectedComponent}
              allComponents={displayedComponents}
              dependencies={dependencies}
              simulationTrace={selectedTrace}
              isSimulationActive={activeSimulation !== null}
              editLayoutMode={editLayoutMode}
              onPreviewStatusChange={handlePreviewStatusChange}
              onSaveLocation={handleSaveLocation}
            />
          </div>

          <BottomBar
            selectedComponent={selectedComponent}
            affectedCount={affectedCount}
            totalCount={displayedComponents.length}
            simulation={activeSimulation}
            activeStepIndex={activeStepIndex}
            isPlayingCascade={isPlayingCascade}
            onTogglePlayCascade={handleTogglePlayCascade}
            onSelectStep={(idx) => {
              setIsPlayingCascade(false);
              setActiveStepIndex(idx);
            }}
            onClearSimulation={handleClearSimulation}
            onOpenDisruption={() => setActiveScreen("disruption")}
            onOpenImpact={() => setActiveScreen("impact")}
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
          currentUser={currentUser}
          environments={environments}
          activeEnvironmentId={activeEnvId}
          onSelectEnvironment={(id) => {
            setActiveEnvId(id);
            setActiveScreen("workspace");
          }}
          onCreateEnvironment={handleCreateEnvironment}
          onUpdateEnvironment={handleUpdateEnvironment}
          onDeleteEnvironment={handleDeleteEnvironment}
          onSeedPreset={handleSeedPreset}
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
      ) : activeScreen === "disruption" ? (
        <DisruptionPage
          environment={activeEnvironment}
          components={components}
          initialDraft={
            selectedId
              ? {
                  name: "Primary Utility Outage",
                  targetComponentId: selectedId,
                  disruptionType: "power_outage",
                  severity: 0.85,
                }
              : null
          }
          onRunDisruption={handleRunDisruption}
        />
      ) : activeScreen === "simulation" ? (
        <SimulationPage
          simulation={activeSimulation}
          activeStepIndex={activeStepIndex}
          onSelectStep={setActiveStepIndex}
          onNavigate={setActiveScreen}
        />
      ) : activeScreen === "impact" ? (
        <ImpactPage
          simulation={activeSimulation}
          onNavigate={setActiveScreen}
        />
      ) : activeScreen === "comparison" ? (
        <ComparisonPage
          environmentId={activeEnvId}
          components={components}
          history={history}
          activeSimulation={activeSimulation}
          onRunInterventionFromBaseline={handleRunInterventionFromBaseline}
          onNavigate={setActiveScreen}
        />
      ) : (
        <HistoryPage
          environment={activeEnvironment}
          components={components}
          dependencies={dependencies}
          history={history}
          onReopenSimulation={handleReopenSimulation}
          onDeleteSimulation={handleDeleteSimulation}
        />
      )}

      {showMfaModal && (
        <MfaSecurityModal
          currentUser={currentUser}
          onUserUpdated={setCurrentUser}
          onClose={() => setShowMfaModal(false)}
        />
      )}
    </div>
  );
}
