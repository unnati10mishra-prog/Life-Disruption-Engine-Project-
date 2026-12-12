import { useState } from "react";
import { Html } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import type { InfrastructureComponent } from "../types/lde";
import { ARCH_PALETTE, STATUS_HEX } from "./materials";

interface BuildingMeshProps {
  component: InfrastructureComponent;
  isSelected: boolean;
  showLabel: boolean;
  onSelect: (id: string) => void;
}

/**
 * Renders a realistic architectural massing model for an infrastructure component.
 * Serves as a clean Phase 2-4 architectural twin before optional Blender .glb swaps.
 */
export function BuildingMesh({
  component,
  isSelected,
  showLabel,
  onSelect,
}: BuildingMeshProps) {
  const [hovered, setHovered] = useState(false);
  const { x, z, width, depth, height, rotationY = 0, archetype } =
    component.location;

  const statusColor = STATUS_HEX[component.status];
  const isNonNormal = component.status !== "normal";

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(component.id);
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  };

  const handlePointerOut = () => {
    setHovered(false);
    document.body.style.cursor = "default";
  };

  const facadeColor =
    archetype === "medical_clinic" || archetype === "library"
      ? ARCH_PALETTE.limestoneIvory
      : archetype === "substation" || archetype === "network_hub"
        ? ARCH_PALETTE.concreteMid
        : ARCH_PALETTE.concreteLight;

  return (
    <group
      position={[x, 0, z]}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* Architectural concrete foundation plinth */}
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <boxGeometry args={[width + 0.6, 0.24, depth + 0.6]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.terrainPlinth}
          roughness={0.92}
        />
      </mesh>

      {/* Selection or hover crisp ground perimeter indicator */}
      {(isSelected || hovered || isNonNormal) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry
            args={[
              Math.max(width, depth) * 0.66,
              Math.max(width, depth) * 0.72,
              32,
            ]}
          />
          <meshBasicMaterial
            color={isSelected ? ARCH_PALETTE.selectionRing : statusColor}
            transparent
            opacity={isSelected ? 0.9 : 0.75}
          />
        </mesh>
      )}

      {/* Archetype-specific architectural massing */}
      {archetype === "water_tower" ? (
        <WaterTowerGeometry
          width={width}
          depth={depth}
          height={height}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
        />
      ) : archetype === "substation" ? (
        <SubstationGeometry
          width={width}
          depth={depth}
          height={height}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
        />
      ) : (
        <StandardBuildingGeometry
          width={width}
          depth={depth}
          height={height}
          facadeColor={facadeColor}
          statusColor={statusColor}
          isNonNormal={isNonNormal}
          hasMast={archetype === "network_hub" || archetype === "emergency_post"}
        />
      )}

      {/* Compact engineering tag above selected/hovered building or when labels are toggled */}
      {(showLabel || isSelected || hovered) && (
        <Html
          position={[0, height + 1.2, 0]}
          center
          distanceFactor={38}
          style={{ pointerEvents: "none" }}
        >
          <div
            style={{
              backgroundColor: "rgba(25, 28, 32, 0.9)",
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
}

function StandardBuildingGeometry({
  width,
  depth,
  height,
  facadeColor,
  statusColor,
  isNonNormal,
  hasMast,
}: {
  width: number;
  depth: number;
  height: number;
  facadeColor: string;
  statusColor: string;
  isNonNormal: boolean;
  hasMast: boolean;
}) {
  const floors = Math.max(1, Math.round(height / 2.2));
  const bodyHeight = height - 0.24;

  return (
    <group>
      {/* Main architectural structural mass */}
      <mesh position={[0, 0.24 + bodyHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, bodyHeight, depth]} />
        <meshStandardMaterial
          color={facadeColor}
          roughness={0.85}
          metalness={0.05}
        />
      </mesh>

      {/* Recessed dark graphite glazing bands per floor */}
      {Array.from({ length: floors }).map((_, idx) => {
        const yPos = 0.24 + (idx + 0.55) * (bodyHeight / floors);
        return (
          <mesh key={idx} position={[0, yPos, 0]} castShadow>
            <boxGeometry args={[width + 0.04, 0.55, depth + 0.04]} />
            <meshStandardMaterial
              color={ARCH_PALETTE.glassDark}
              roughness={0.18}
              metalness={0.35}
            />
          </mesh>
        );
      })}

      {/* Roof parapet trim — displays restrained status colour when affected */}
      <mesh position={[0, height + 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.14, 0.2, depth + 0.14]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.steelDark}
          roughness={0.6}
          metalness={0.3}
        />
      </mesh>

      {/* Rooftop HVAC mechanical penthouse */}
      <mesh
        position={[width * 0.16, height + 0.45, -depth * 0.12]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width * 0.34, 0.55, depth * 0.34]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.steelDark}
          roughness={0.7}
          metalness={0.35}
        />
      </mesh>

      {/* Communications mast for Network Hub / Emergency Post */}
      {hasMast && (
        <mesh position={[-width * 0.22, height + 1.4, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.1, 2.5, 8]} />
          <meshStandardMaterial
            color={ARCH_PALETTE.concreteMid}
            roughness={0.5}
            metalness={0.6}
          />
        </mesh>
      )}
    </group>
  );
}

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
  const legHeight = height * 0.62;
  const tankHeight = height * 0.34;
  const legOffset = Math.min(width, depth) * 0.28;

  return (
    <group>
      {/* Pump house at base */}
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.72, 1.6, depth * 0.72]} />
        <meshStandardMaterial color={ARCH_PALETTE.concreteMid} roughness={0.88} />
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
          position={[lx, 0.24 + legHeight / 2, lz]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.16, 0.2, legHeight, 8]} />
          <meshStandardMaterial
            color={ARCH_PALETTE.steelDark}
            roughness={0.55}
            metalness={0.5}
          />
        </mesh>
      ))}

      {/* Elevated cylindrical reservoir */}
      <mesh
        position={[0, legHeight + tankHeight / 2, 0]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[width * 0.44, width * 0.42, tankHeight, 24]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.concreteLight}
          roughness={0.75}
          metalness={0.15}
        />
      </mesh>

      {/* Reservoir collar trim */}
      <mesh position={[0, legHeight + tankHeight + 0.1, 0]} castShadow>
        <cylinderGeometry args={[width * 0.46, width * 0.46, 0.22, 24]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.steelDark}
          roughness={0.6}
          metalness={0.35}
        />
      </mesh>
    </group>
  );
}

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
      {/* Control room wing */}
      <mesh
        position={[-width * 0.22, 0.24 + height / 2, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width * 0.45, height, depth * 0.85]} />
        <meshStandardMaterial color={ARCH_PALETTE.concreteMid} roughness={0.85} />
      </mesh>

      {/* Status collar on control room roof */}
      <mesh position={[-width * 0.22, height + 0.3, 0]} castShadow>
        <boxGeometry args={[width * 0.47, 0.16, depth * 0.87]} />
        <meshStandardMaterial
          color={isNonNormal ? statusColor : ARCH_PALETTE.steelDark}
          roughness={0.6}
        />
      </mesh>

      {/* Twin transformer bays */}
      {[-depth * 0.22, depth * 0.22].map((tz, idx) => (
        <mesh
          key={idx}
          position={[width * 0.24, 0.24 + height * 0.36, tz]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width * 0.32, height * 0.72, depth * 0.3]} />
          <meshStandardMaterial
            color={ARCH_PALETTE.steelDark}
            roughness={0.5}
            metalness={0.45}
          />
        </mesh>
      ))}
    </group>
  );
}
