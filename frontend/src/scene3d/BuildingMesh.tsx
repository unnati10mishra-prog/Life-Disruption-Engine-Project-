import { useMemo, useRef, useState } from "react";
import { Html, TransformControls } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type * as THREE from "three";
import type { BuildingArchetype, InfrastructureComponent } from "../types/lde";
import {
  ARCH_PALETTE,
  STATUS_HEX,
  getCurtainWallTexture,
  getMasonryTexture,
} from "./materials";
import { GlbBuildingModel } from "./GlbBuildingModel";

interface BuildingMeshProps {
  component: InfrastructureComponent;
  isSelected: boolean;
  showLabel: boolean;
  editLayoutMode?: boolean;
  transformMode?: "translate" | "rotate";
  onDraggingChange?: (dragging: boolean) => void;
  onTransformCommit?: (
    id: string,
    x: number,
    z: number,
    rotationY: number
  ) => void;
  onSelect: (id: string) => void;
}

/**
 * Renders detailed, archetype-specific architectural buildings (or custom .glb models)
 * with natural brick/limestone/timber/steel/glass materials and soft shadows.
 */
export function BuildingMesh({
  component,
  isSelected,
  showLabel,
  editLayoutMode = false,
  transformMode = "translate",
  onDraggingChange,
  onTransformCommit,
  onSelect,
}: BuildingMeshProps) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null!);
  const {
    x,
    z,
    width,
    depth,
    height,
    rotationY = 0,
    archetype,
    modelUrl,
    modelScale = 1,
  } = component.location;

  const statusColor = STATUS_HEX[component.status];
  const isNonNormal = component.status !== "normal";

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(component.id);
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = editLayoutMode && isSelected ? "grab" : "pointer";
  };

  const handlePointerOut = () => {
    setHovered(false);
    document.body.style.cursor = "default";
  };

  const proceduralGeometry = renderArchetypeGeometry({
    archetype,
    width,
    depth,
    height,
    statusColor,
    isNonNormal,
  });

  const meshGroup = (
    <group
      ref={groupRef}
      position={[x, 0, z]}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* Concrete / travertine architectural podium */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[width + 0.75, 0.28, depth + 0.75]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.terrainPlinth}
          roughness={0.92}
        />
      </mesh>

      {/* Selection / hover / non-normal status ground ring */}
      {(isSelected || hovered || isNonNormal) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
          <ringGeometry
            args={[
              Math.max(width, depth) * 0.65,
              Math.max(width, depth) * 0.72,
              40,
            ]}
          />
          <meshBasicMaterial
            color={isSelected ? ARCH_PALETTE.selectionRing : statusColor}
            transparent
            opacity={isSelected ? 0.92 : 0.8}
          />
        </mesh>
      )}

      {/* Subtle architectural pulse ring when disrupted */}
      {component.status === "disrupted" && (
        <DisruptedPulseRing radius={Math.max(width, depth) * 0.76} color={statusColor} />
      )}

      {modelUrl ? (
        <GlbBuildingModel
          modelUrl={modelUrl}
          scale={modelScale}
          fallback={proceduralGeometry}
        />
      ) : (
        proceduralGeometry
      )}

      {/* Compact engineering tag */}
      {(showLabel || isSelected || hovered) && (
        <Html
          position={[0, height + 1.35, 0]}
          center
          distanceFactor={38}
          style={{ pointerEvents: "none" }}
        >
          <div
            style={{
              backgroundColor: "rgba(25, 28, 32, 0.92)",
              border: `1px solid ${isSelected ? "#eae6df" : "#4d545e"}`,
              color: "#eae6df",
              padding: "3px 7px",
              borderRadius: "2px",
              fontSize: "10px",
              fontFamily: "var(--font-mono)",
              whiteSpace: "nowrap",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                backgroundColor: statusColor,
                display: "inline-block",
              }}
            />
            <span>{component.code}</span>
            <span style={{ color: "#b8b2a8" }}>{component.name}</span>
          </div>
        </Html>
      )}
    </group>
  );

  if (editLayoutMode && isSelected) {
    return (
      <TransformControls
        object={groupRef}
        mode={transformMode}
        showX={transformMode === "translate"}
        showY={transformMode === "rotate"}
        showZ={transformMode === "translate"}
        translationSnap={0.5}
        rotationSnap={Math.PI / 12}
        onMouseDown={() => onDraggingChange?.(true)}
        onMouseUp={() => {
          onDraggingChange?.(false);
          if (groupRef.current && onTransformCommit) {
            const nextX = Math.round(groupRef.current.position.x * 2) / 2;
            const nextZ = Math.round(groupRef.current.position.z * 2) / 2;
            const nextRotY =
              Math.round(groupRef.current.rotation.y * 100) / 100;
            onTransformCommit(component.id, nextX, nextZ, nextRotY);
          }
        }}
      >
        {meshGroup}
      </TransformControls>
    );
  }

  return meshGroup;
}

function renderArchetypeGeometry({
  archetype,
  width,
  depth,
  height,
  statusColor,
  isNonNormal,
}: {
  archetype: BuildingArchetype;
  width: number;
  depth: number;
  height: number;
  statusColor: string;
  isNonNormal: boolean;
}) {
  switch (archetype) {
    case "water_tower":
      return (
        <WaterTowerGeometry
          width={width}
          depth={depth}
          height={height}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
        />
      );
    case "substation":
      return (
        <SubstationGeometry
          width={width}
          depth={depth}
          height={height}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
        />
      );
    case "transit_hub":
      return (
        <TransitHubGeometry
          width={width}
          depth={depth}
          height={height}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
        />
      );
    case "library":
      return (
        <LibraryGeometry
          width={width}
          depth={depth}
          height={height}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
        />
      );
    case "medical_clinic":
      return (
        <MedicalClinicGeometry
          width={width}
          depth={depth}
          height={height}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
        />
      );
    case "hostel_wing":
      return (
        <HostelGeometry
          width={width}
          depth={depth}
          height={height}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
        />
      );
    case "network_hub":
    case "emergency_post":
      return (
        <TechPavilionGeometry
          width={width}
          depth={depth}
          height={height}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
          isEmergency={archetype === "emergency_post"}
        />
      );
    case "academic_block":
    default:
      return (
        <AcademicBrickGeometry
          width={width}
          depth={depth}
          height={height}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
        />
      );
  }
}

/**
 * Academic Building: Terracotta brick facade, limestone floor bands, mullioned curtain-wall glass,
 * protruding entrance canopy, and rooftop HVAC unit.
 */
function AcademicBrickGeometry({
  width,
  depth,
  height,
  statusColor,
  isNonNormal,
}: {
  width: number;
  depth: number;
  height: number;
  statusColor: string;
  isNonNormal: boolean;
}) {
  const glassTex = useMemo(() => getCurtainWallTexture(), []);
  const brickTex = useMemo(
    () => getMasonryTexture(ARCH_PALETTE.terracottaBrick),
    []
  );
  const floors = Math.max(2, Math.round(height / 2.2));
  const bodyHeight = height - 0.28;

  return (
    <group>
      {/* Main terracotta brick structure */}
      <mesh position={[0, 0.28 + bodyHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, bodyHeight, depth]} />
        <meshStandardMaterial map={brickTex} roughness={0.86} />
      </mesh>

      {/* Recessed curtain-wall glazing bands + limestone cornice */}
      {Array.from({ length: floors }).map((_, idx) => {
        const yPos = 0.28 + (idx + 0.52) * (bodyHeight / floors);
        return (
          <group key={idx}>
            <mesh position={[0, yPos, 0]} castShadow>
              <boxGeometry args={[width + 0.06, 0.82, depth + 0.06]} />
              <meshStandardMaterial
                map={glassTex}
                roughness={0.16}
                metalness={0.48}
              />
            </mesh>
            <mesh position={[0, yPos + 0.52, 0]}>
              <boxGeometry args={[width + 0.16, 0.12, depth + 0.16]} />
              <meshStandardMaterial
                color={ARCH_PALETTE.sandstoneWarm}
                roughness={0.82}
              />
            </mesh>
          </group>
        );
      })}

      {/* Architectural entrance canopy */}
      <mesh position={[0, 1.35, depth / 2 + 0.48]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.36, 0.16, 0.95]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.steelDark}
          roughness={0.55}
          metalness={0.4}
        />
      </mesh>

      {/* Roof parapet status trim */}
      <mesh position={[0, height + 0.1, 0]} castShadow>
        <boxGeometry args={[width + 0.2, 0.22, depth + 0.2]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.steelDark}
          roughness={0.55}
          metalness={0.35}
        />
      </mesh>

      {/* Rooftop mechanical plant */}
      <mesh position={[width * 0.18, height + 0.5, -depth * 0.1]} castShadow>
        <boxGeometry args={[width * 0.32, 0.65, depth * 0.36]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.concreteMid}
          roughness={0.75}
          metalness={0.25}
        />
      </mesh>

      {/* Tilted rooftop solar photovoltaic arrays */}
      {[-width * 0.25, -width * 0.05].map((sx, idx) => (
        <mesh
          key={idx}
          position={[sx, height + 0.32, depth * 0.12]}
          rotation={[-0.25, 0, 0]}
          castShadow
        >
          <boxGeometry args={[width * 0.16, 0.06, depth * 0.42]} />
          <meshStandardMaterial
            color="#223142"
            roughness={0.2}
            metalness={0.65}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Central Research Library: Limestone/ivory cladding, vertical colonnade fins, and glass atrium skylight.
 */
function LibraryGeometry({
  width,
  depth,
  height,
  statusColor,
  isNonNormal,
}: {
  width: number;
  depth: number;
  height: number;
  statusColor: string;
  isNonNormal: boolean;
}) {
  const glassTex = useMemo(() => getCurtainWallTexture(), []);
  const bodyHeight = height - 0.28;
  const finCount = 5;

  return (
    <group>
      {/* Stepped sandstone entry podium */}
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.5, 0.18, depth + 0.5]} />
        <meshStandardMaterial color={ARCH_PALETTE.sandstoneWarm} roughness={0.85} />
      </mesh>

      {/* Inner glass reading core */}
      <mesh position={[0, 0.28 + bodyHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.92, bodyHeight, depth * 0.92]} />
        <meshStandardMaterial
          map={glassTex}
          roughness={0.15}
          metalness={0.5}
        />
      </mesh>

      {/* Limestone colonnade fins along front & back */}
      {Array.from({ length: finCount }).map((_, idx) => {
        const fx = -width * 0.38 + idx * ((width * 0.76) / (finCount - 1));
        return (
          <mesh
            key={idx}
            position={[fx, 0.28 + bodyHeight / 2, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.38, bodyHeight, depth + 0.14]} />
            <meshStandardMaterial
              color={ARCH_PALETTE.limestoneIvory}
              roughness={0.82}
            />
          </mesh>
        );
      })}

      {/* Roof cornice */}
      <mesh position={[0, height + 0.08, 0]} castShadow>
        <boxGeometry args={[width + 0.25, 0.24, depth + 0.25]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.bronzeMullion}
          roughness={0.5}
          metalness={0.35}
        />
      </mesh>

      {/* Raised central glass skylight atrium */}
      <mesh position={[0, height + 0.42, 0]} castShadow>
        <boxGeometry args={[width * 0.54, 0.48, depth * 0.54]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.glassSkylight}
          roughness={0.12}
          metalness={0.55}
        />
      </mesh>
    </group>
  );
}

/**
 * Medical Centre: Clean architectural off-white cladding, bronze mullions, covered ambulance portico,
 * and muted terracotta medical emblem.
 */
function MedicalClinicGeometry({
  width,
  depth,
  height,
  statusColor,
  isNonNormal,
}: {
  width: number;
  depth: number;
  height: number;
  statusColor: string;
  isNonNormal: boolean;
}) {
  const glassTex = useMemo(() => getCurtainWallTexture(), []);
  const bodyHeight = height - 0.28;

  return (
    <group>
      <mesh position={[0, 0.28 + bodyHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, bodyHeight, depth]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.medicalCladding}
          roughness={0.75}
          metalness={0.05}
        />
      </mesh>

      {/* Two horizontal clinical glazing bands */}
      {[0.38, 0.74].map((ratio, idx) => (
        <mesh key={idx} position={[0, 0.28 + bodyHeight * ratio, 0]}>
          <boxGeometry args={[width + 0.06, 0.72, depth + 0.06]} />
          <meshStandardMaterial
            map={glassTex}
            roughness={0.14}
            metalness={0.45}
          />
        </mesh>
      ))}

      {/* Ambulance / triage portico canopy */}
      <mesh position={[-width * 0.24, 1.55, depth / 2 + 0.65]} castShadow>
        <boxGeometry args={[width * 0.42, 0.18, 1.3]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.bronzeMullion}
          roughness={0.45}
          metalness={0.45}
        />
      </mesh>

      {/* Restrained terracotta medical cross emblem on front parapet */}
      <group position={[width * 0.28, height - 0.55, depth / 2 + 0.05]}>
        <mesh>
          <boxGeometry args={[0.75, 0.24, 0.08]} />
          <meshStandardMaterial color="#8f3d38" roughness={0.65} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.24, 0.75, 0.08]} />
          <meshStandardMaterial color="#8f3d38" roughness={0.65} />
        </mesh>
      </group>

      {/* Parapet trim */}
      <mesh position={[0, height + 0.08, 0]} castShadow>
        <boxGeometry args={[width + 0.16, 0.2, depth + 0.16]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.steelDark}
          roughness={0.55}
        />
      </mesh>
    </group>
  );
}

/**
 * Student Hostels: Warm sandstone body with cedar-timber balcony louvers and projecting slab ledges.
 */
function HostelGeometry({
  width,
  depth,
  height,
  statusColor,
  isNonNormal,
}: {
  width: number;
  depth: number;
  height: number;
  statusColor: string;
  isNonNormal: boolean;
}) {
  const glassTex = useMemo(() => getCurtainWallTexture(), []);
  const floors = Math.max(2, Math.round(height / 2.1));
  const bodyHeight = height - 0.28;

  return (
    <group>
      <mesh position={[0, 0.28 + bodyHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, bodyHeight, depth]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.sandstoneWarm}
          roughness={0.86}
        />
      </mesh>

      {/* Cedar timber vertical architectural accent core */}
      <mesh position={[0, 0.28 + bodyHeight / 2, 0]} castShadow>
        <boxGeometry args={[width * 0.22, bodyHeight + 0.05, depth + 0.18]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.cedarTimber}
          roughness={0.82}
        />
      </mesh>

      {/* Balcony slabs & residential glazing per floor */}
      {Array.from({ length: floors }).map((_, idx) => {
        const yPos = 0.28 + (idx + 0.5) * (bodyHeight / floors);
        return (
          <group key={idx}>
            <mesh position={[0, yPos, 0]}>
              <boxGeometry args={[width + 0.04, 0.65, depth + 0.04]} />
              <meshStandardMaterial
                map={glassTex}
                roughness={0.18}
                metalness={0.42}
              />
            </mesh>
            <mesh position={[0, yPos - 0.36, 0]} castShadow>
              <boxGeometry args={[width + 0.36, 0.1, depth + 0.36]} />
              <meshStandardMaterial
                color={ARCH_PALETTE.limestoneIvory}
                roughness={0.85}
              />
            </mesh>
          </group>
        );
      })}

      <mesh position={[0, height + 0.08, 0]} castShadow>
        <boxGeometry args={[width + 0.2, 0.2, depth + 0.2]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.steelDark}
          roughness={0.6}
        />
      </mesh>
    </group>
  );
}

/**
 * Network Hub & Emergency Ops Post: Dark anodized graphite-zinc cladding + mast + radar/dish.
 */
function TechPavilionGeometry({
  width,
  depth,
  height,
  statusColor,
  isNonNormal,
  isEmergency,
}: {
  width: number;
  depth: number;
  height: number;
  statusColor: string;
  isNonNormal: boolean;
  isEmergency: boolean;
}) {
  const glassTex = useMemo(() => getCurtainWallTexture(), []);
  const bodyHeight = height - 0.28;

  return (
    <group>
      <mesh position={[0, 0.28 + bodyHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, bodyHeight, depth]} />
        <meshStandardMaterial
          color={isEmergency ? "#46525f" : ARCH_PALETTE.anodizedGraphite}
          roughness={0.55}
          metalness={0.35}
        />
      </mesh>

      {/* Horizontal steel louver & glazing ribbon */}
      <mesh position={[0, 0.28 + bodyHeight * 0.58, 0]}>
        <boxGeometry args={[width + 0.06, 0.7, depth + 0.06]} />
        <meshStandardMaterial
          map={glassTex}
          roughness={0.15}
          metalness={0.5}
        />
      </mesh>

      {/* Parapet trim */}
      <mesh position={[0, height + 0.08, 0]} castShadow>
        <boxGeometry args={[width + 0.16, 0.2, depth + 0.16]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.bronzeMullion}
          roughness={0.5}
          metalness={0.4}
        />
      </mesh>

      {/* Communications mast + microwave dish */}
      <mesh position={[-width * 0.22, height + 1.45, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.11, 2.7, 8]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.concreteLight}
          roughness={0.45}
          metalness={0.65}
        />
      </mesh>
      <mesh
        position={[-width * 0.22, height + 2.25, 0.22]}
        rotation={[Math.PI / 3, 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.38, 0.12, 0.18, 16]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.limestoneIvory}
          roughness={0.4}
          metalness={0.35}
        />
      </mesh>
    </group>
  );
}

/**
 * Transit Hub: Cantilevered architectural steel & tinted-glass shelter canopy over asphalt bays.
 */
function TransitHubGeometry({
  width,
  depth,
  height,
  statusColor,
  isNonNormal,
}: {
  width: number;
  depth: number;
  height: number;
  statusColor: string;
  isNonNormal: boolean;
}) {
  return (
    <group>
      {/* Ticket/control kiosk */}
      <mesh
        position={[-width * 0.3, 0.28 + (height - 0.5) / 2, -depth * 0.15]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width * 0.28, height - 0.5, depth * 0.5]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.anodizedGraphite}
          roughness={0.6}
          metalness={0.3}
        />
      </mesh>

      {/* Structural steel canopy columns */}
      {[-width * 0.36, 0, width * 0.36].map((cx, idx) => (
        <mesh key={idx} position={[cx, height / 2, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.12, height, 8]} />
          <meshStandardMaterial
            color={ARCH_PALETTE.steelDark}
            roughness={0.45}
            metalness={0.6}
          />
        </mesh>
      ))}

      {/* Cantilevered glass & steel canopy roof */}
      <mesh position={[0, height + 0.08, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.5, 0.16, depth + 0.6]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.glassSkylight}
          roughness={0.14}
          metalness={0.55}
        />
      </mesh>
      <mesh position={[0, height + 0.18, 0.2]} castShadow>
        <boxGeometry args={[width + 0.56, 0.08, depth + 0.66]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.steelDark}
          roughness={0.5}
          metalness={0.45}
        />
      </mesh>
    </group>
  );
}

/**
 * Water Tower: Pump house, cross-braced steel lattice columns, slate-blue steel tank, and roof collar.
 */
function WaterTowerGeometry({
  width,
  depth,
  height,
  statusColor,
  isNonNormal,
}: {
  width: number;
  depth: number;
  height: number;
  statusColor: string;
  isNonNormal: boolean;
}) {
  const legHeight = height * 0.6;
  const tankHeight = height * 0.35;
  const legOffset = Math.min(width, depth) * 0.28;

  return (
    <group>
      {/* Concrete pump station at base */}
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.72, 1.6, depth * 0.72]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.sandstoneWarm}
          roughness={0.85}
        />
      </mesh>

      {/* Four structural steel legs */}
      {[
        [-legOffset, -legOffset],
        [legOffset, -legOffset],
        [-legOffset, legOffset],
        [legOffset, legOffset],
      ].map(([lx, lz], idx) => (
        <mesh
          key={idx}
          position={[lx, 0.28 + legHeight / 2, lz]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.16, 0.2, legHeight, 8]} />
          <meshStandardMaterial
            color={ARCH_PALETTE.steelDark}
            roughness={0.5}
            metalness={0.55}
          />
        </mesh>
      ))}

      {/* Central riser pipe */}
      <mesh position={[0, 0.28 + legHeight / 2, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, legHeight, 12]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.concreteMid}
          roughness={0.55}
          metalness={0.45}
        />
      </mesh>

      {/* Elevated painted slate-blue steel water tank */}
      <mesh
        position={[0, legHeight + tankHeight / 2, 0]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[width * 0.44, width * 0.42, tankHeight, 28]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.slateBlueSteel}
          roughness={0.48}
          metalness={0.35}
        />
      </mesh>

      {/* Tank collar trim */}
      <mesh position={[0, legHeight + tankHeight + 0.1, 0]} castShadow>
        <cylinderGeometry args={[width * 0.46, width * 0.46, 0.22, 28]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.limestoneIvory}
          roughness={0.6}
          metalness={0.25}
        />
      </mesh>
    </group>
  );
}

/**
 * Electrical Substation: Control building, galvanized transformer units, ceramic insulators,
 * and muted-amber perimeter safety bollards.
 */
function SubstationGeometry({
  width,
  depth,
  height,
  statusColor,
  isNonNormal,
}: {
  width: number;
  depth: number;
  height: number;
  statusColor: string;
  isNonNormal: boolean;
}) {
  return (
    <group>
      {/* Brick/concrete control wing */}
      <mesh
        position={[-width * 0.22, 0.28 + height / 2, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width * 0.45, height, depth * 0.85]} />
        <meshStandardMaterial color={ARCH_PALETTE.concreteMid} roughness={0.82} />
      </mesh>

      {/* Status collar on control room roof */}
      <mesh position={[-width * 0.22, height + 0.34, 0]} castShadow>
        <boxGeometry args={[width * 0.48, 0.18, depth * 0.88]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.bronzeMullion}
          roughness={0.55}
          metalness={0.35}
        />
      </mesh>

      {/* Twin industrial transformers with ceramic bushings */}
      {[-depth * 0.22, depth * 0.22].map((tz, idx) => (
        <group key={idx} position={[width * 0.22, 0, tz]}>
          <mesh position={[0, 0.28 + height * 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[width * 0.32, height * 0.68, depth * 0.32]} />
            <meshStandardMaterial
              color={ARCH_PALETTE.slateBlueSteel}
              roughness={0.48}
              metalness={0.5}
            />
          </mesh>
          {/* Ceramic high-voltage insulators */}
          {[-0.35, 0, 0.35].map((ix, bIdx) => (
            <mesh
              key={bIdx}
              position={[ix, 0.28 + height * 0.78, 0]}
              castShadow
            >
              <cylinderGeometry args={[0.07, 0.09, 0.55, 8]} />
              <meshStandardMaterial
                color={ARCH_PALETTE.limestoneIvory}
                roughness={0.35}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Safety perimeter bollards */}
      {[-width * 0.44, 0, width * 0.44].map((bx, idx) => (
        <mesh key={idx} position={[bx, 0.6, depth * 0.46]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.65, 8]} />
          <meshStandardMaterial color="#b8873d" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function DisruptedPulseRing({
  radius,
  color,
}: {
  radius: number;
  color: string;
}) {
  const ringRef = useRef<THREE.Mesh | null>(null);

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const t = (clock.getElapsedTime() * 0.7) % 1;
    const scale = 1 + t * 0.45;
    ringRef.current.scale.set(scale, scale, 1);
    const mat = ringRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - t) * 0.65;
  });

  return (
    <mesh
      ref={ringRef}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.055, 0]}
    >
      <ringGeometry args={[radius, radius + 0.25, 40]} />
      <meshBasicMaterial color={color} transparent opacity={0.65} />
    </mesh>
  );
}
