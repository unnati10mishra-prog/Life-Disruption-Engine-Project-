import { useEffect, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { DependencyLink, InfrastructureComponent } from "../types/lde";
import { CampusGround } from "./CampusGround";
import { BuildingMesh } from "./BuildingMesh";
import { DependencyOverlay3D } from "./DependencyOverlay3D";

export type CameraPreset = "overview" | "top_down" | "reset";

interface CampusScene3DProps {
  components: InfrastructureComponent[];
  dependencies: DependencyLink[];
  selectedId: string | null;
  showLabels: boolean;
  showDependencies: boolean;
  showGrid: boolean;
  cameraPresetRequest: { preset: CameraPreset; nonce: number } | null;
  onSelectComponent: (id: string | null) => void;
}

function CameraController({
  presetRequest,
}: {
  presetRequest: { preset: CameraPreset; nonce: number } | null;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  useEffect(() => {
    if (!presetRequest || !controlsRef.current) return;
    const controls = controlsRef.current;

    if (presetRequest.preset === "top_down") {
      camera.position.set(0, 48, 2.5);
      controls.target.set(0, 0, 2);
    } else {
      camera.position.set(28, 22, 32);
      controls.target.set(0, 0, 2);
    }
    controls.update();
  }, [presetRequest, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={10}
      maxDistance={75}
      maxPolarAngle={Math.PI / 2 - 0.06}
      target={[0, 0, 2]}
    />
  );
}

/**
 * Central interactive 3D architectural digital twin workspace.
 * Uses natural daylight + soft PCF shadows and restrained architectural materials.
 */
export function CampusScene3D({
  components,
  dependencies,
  selectedId,
  showLabels,
  showDependencies,
  showGrid,
  cameraPresetRequest,
  onSelectComponent,
}: CampusScene3DProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [28, 22, 32], fov: 42, near: 0.5, far: 200 }}
      style={{ width: "100%", height: "100%", background: "#23282e" }}
    >
      <fog attach="fog" args={["#23282e", 58, 125]} />

      {/* Natural architectural daylighting */}
      <hemisphereLight args={["#dfe4ea", "#4a4e54", 0.75]} />
      <directionalLight
        position={[26, 36, 20]}
        intensity={1.55}
        color="#f5f1e8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={5}
        shadow-camera-far={110}
        shadow-camera-left={-35}
        shadow-camera-right={35}
        shadow-camera-top={35}
        shadow-camera-bottom={-35}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-20, 14, -18]}
        intensity={0.35}
        color="#c6d0db"
      />

      <CameraController presetRequest={cameraPresetRequest} />

      <CampusGround
        showGrid={showGrid}
        onClearSelection={() => onSelectComponent(null)}
      />

      {components.map((component) => (
        <BuildingMesh
          key={component.id}
          component={component}
          isSelected={component.id === selectedId}
          showLabel={showLabels}
          onSelect={(id) => onSelectComponent(id)}
        />
      ))}

      <DependencyOverlay3D
        components={components}
        dependencies={dependencies}
        selectedId={selectedId}
        showAll={showDependencies}
      />
    </Canvas>
  );
}
