import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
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
  editLayoutMode?: boolean;
  transformMode?: "translate" | "rotate";
  cameraPresetRequest: { preset: CameraPreset; nonce: number } | null;
  onSelectComponent: (id: string | null) => void;
  onTransformCommit?: (
    id: string,
    x: number,
    z: number,
    rotationY: number
  ) => void;
}

function CameraController({
  presetRequest,
  orbitEnabled,
}: {
  presetRequest: { preset: CameraPreset; nonce: number } | null;
  orbitEnabled: boolean;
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
      camera.position.set(27, 20, 31);
      controls.target.set(0, 0, 2);
    }
    controls.update();
  }, [presetRequest, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={orbitEnabled}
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
 * Offline atmospheric sky dome gradient (muted slate-blue zenith to warm stone horizon).
 */
function ArchitecturalSkyDome() {
  const skyTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 4;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#242c36");
    grad.addColorStop(0.45, "#36414d");
    grad.addColorStop(0.62, "#555c63");
    grad.addColorStop(1.0, "#31353b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  return (
    <mesh>
      <sphereGeometry args={[140, 24, 16]} />
      <meshBasicMaterial map={skyTexture} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  );
}

/**
 * Central interactive 3D architectural digital twin workspace.
 * Uses natural afternoon sunlight, soft shadows, procedural IBL reflections,
 * and realistic architectural materials.
 */
export function CampusScene3D({
  components,
  dependencies,
  selectedId,
  showLabels,
  showDependencies,
  showGrid,
  editLayoutMode = false,
  transformMode = "translate",
  cameraPresetRequest,
  onSelectComponent,
  onTransformCommit,
}: CampusScene3DProps) {
  const [isDraggingGizmo, setIsDraggingGizmo] = useState(false);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      camera={{ position: [27, 20, 31], fov: 42, near: 0.5, far: 250 }}
      style={{ width: "100%", height: "100%", background: "#29313a" }}
    >
      <fog attach="fog" args={["#3c434b", 62, 138]} />

      <ArchitecturalSkyDome />

      {/* Offline image-based lighting so glass & steel catch crisp architectural reflections */}
      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#f3eadb"
          scale={[30, 12, 1]}
          position={[25, 22, 15]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#9eb0c4"
          scale={[40, 20, 1]}
          position={[-20, 25, -20]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.5}
          color="#686a62"
          scale={[60, 60, 1]}
          position={[0, -8, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Warm afternoon architectural sun + cool sky fill */}
      <hemisphereLight args={["#cfd9e4", "#4b4e47", 0.65]} />
      <directionalLight
        position={[28, 32, 22]}
        intensity={1.75}
        color="#f7ebd8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={5}
        shadow-camera-far={120}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={38}
        shadow-camera-bottom={-38}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-24, 14, -20]}
        intensity={0.42}
        color="#b8c7d8"
      />

      <CameraController
        presetRequest={cameraPresetRequest}
        orbitEnabled={!isDraggingGizmo}
      />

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
          editLayoutMode={editLayoutMode}
          transformMode={transformMode}
          onDraggingChange={setIsDraggingGizmo}
          onTransformCommit={onTransformCommit}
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
