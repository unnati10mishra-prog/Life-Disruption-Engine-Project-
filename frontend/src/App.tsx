import { useEffect, useMemo, useState } from "react";
import type {
  InfrastructureCategory,
  InfrastructureComponent,
  OperationalStatus,
  ScreenId,
} from "./types/lde";
import {
  SYNTHETIC_COMPONENTS,
  SYNTHETIC_DEPENDENCIES,
  SYNTHETIC_ENVIRONMENT,
} from "./data/syntheticCampusPlaceholder";
import { TopBar } from "./components/layout/TopBar";
import { LeftSidebar } from "./components/layout/LeftSidebar";
import { RightInspector } from "./components/layout/RightInspector";
import { BottomBar } from "./components/layout/BottomBar";
import { PlaceholderScreen } from "./components/layout/PlaceholderScreen";
import {
  CampusScene3D,
  type CameraPreset,
} from "./scene3d/CampusScene3D";

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>("workspace");
  const [components, setComponents] =
    useState<InfrastructureComponent[]>(SYNTHETIC_COMPONENTS);
  const [selectedId, setSelectedId] = useState<string | null>(
    SYNTHETIC_COMPONENTS[0].id
  );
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

  // Live backend health check
  const [backendHealthy, setBackendHealthy] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => setBackendHealthy(res.ok))
      .catch(() => setBackendHealthy(false));
  }, []);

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
    setComponents(SYNTHETIC_COMPONENTS);
  };

  const triggerCameraPreset = (preset: CameraPreset) => {
    setCameraPresetRequest((prev) => ({
      preset,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  };

  return (
    <div className="lde-shell">
      <TopBar
        environment={SYNTHETIC_ENVIRONMENT}
        activeScreen={activeScreen}
        onSelectScreen={setActiveScreen}
        backendHealthy={backendHealthy}
      />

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
              {/* Top floating camera & layer controls */}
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
                dependencies={SYNTHETIC_DEPENDENCIES}
                selectedId={selectedId}
                showLabels={showLabels}
                showDependencies={showDependencies}
                showGrid={showGrid}
                cameraPresetRequest={cameraPresetRequest}
                onSelectComponent={setSelectedId}
              />

              {/* Compact restrained status legend */}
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
              dependencies={SYNTHETIC_DEPENDENCIES}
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
      ) : (
        <PlaceholderScreen
          screenId={activeScreen}
          environment={SYNTHETIC_ENVIRONMENT}
          componentCount={components.length}
          dependencyCount={SYNTHETIC_DEPENDENCIES.length}
          onOpenWorkspace={() => setActiveScreen("workspace")}
        />
      )}
    </div>
  );
}
