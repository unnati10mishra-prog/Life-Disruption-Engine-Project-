import { useMemo } from "react";
import { ARCH_PALETTE, getTurfTexture } from "./materials";

interface CampusGroundProps {
  showGrid: boolean;
  onClearSelection: () => void;
}

const TREE_POSITIONS: [number, number, number, boolean][] = [
  [-12.6, -7, 1.05, false],
  [-12.6, 0.5, 0.9, true],
  [-7.8, -6, 0.85, false],
  [7.4, -10.5, 1.0, true],
  [11.6, 1.0, 1.15, false],
  [-7.5, 19.5, 0.95, true],
  [-0.5, 7.2, 1.0, false],
  [21.5, 2.5, 1.05, true],
  [-22.5, 1.5, 0.9, false],
  [20.5, -12, 0.95, false],
  [12.5, 16.5, 1.0, true],
];

const LAMP_POSITIONS: [number, number][] = [
  [-8.2, 1.3],
  [-2.0, 1.3],
  [6.0, 1.3],
  [14.0, 1.3],
  [-8.2, 5.7],
  [2.0, 5.7],
  [14.0, 5.7],
  [-12.6, -11],
  [-12.6, 12],
];

/**
 * Landscaped campus grounds: grass quads, curbed asphalt roads with lane markings,
 * travertine pedestrian plaza, reflecting water pool, streetlamps, and layered trees.
 */
export function CampusGround({
  showGrid,
  onClearSelection,
}: CampusGroundProps) {
  const turfTexture = useMemo(() => getTurfTexture(), []);

  return (
    <group>
      {/* Perimeter stone base */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.04, 2]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onClearSelection();
        }}
      >
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.terrainStone}
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>

      {/* Landscaped campus lawn pad */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 2]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onClearSelection();
        }}
      >
        <planeGeometry args={[64, 58]} />
        <meshStandardMaterial
          map={turfTexture}
          roughness={0.96}
          metalness={0.0}
        />
      </mesh>

      {/* Subtle architectural reference grid */}
      {showGrid && (
        <gridHelper
          args={[76, 38, ARCH_PALETTE.gridLine, "#555c52"]}
          position={[0, 0.004, 2]}
        />
      )}

      {/* --- Asphalt Roads with Curbs & Dashed Lane Markings --- */}
      {/* Main East-West Avenue */}
      <RoadStrip x={0} z={3.5} length={58} width={3.8} horizontal />
      {/* West Utility & Transit Spine */}
      <RoadStrip x={-10.5} z={2} length={50} width={3.4} horizontal={false} />
      {/* East Academic & Medical Drive */}
      <RoadStrip x={9.5} z={1} length={44} width={2.8} horizontal={false} />

      {/* Central Travertine Pedestrian Plaza & Courtyard */}
      <mesh position={[3.2, 0.025, -2.5]} receiveShadow>
        <boxGeometry args={[17.8, 0.05, 13.6]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.plazaBorder}
          roughness={0.9}
        />
      </mesh>
      <mesh position={[3.2, 0.035, -2.5]} receiveShadow>
        <boxGeometry args={[17.0, 0.05, 12.8]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.plazaTravertine}
          roughness={0.88}
          metalness={0.02}
        />
      </mesh>

      {/* Connecting pedestrian walkways from plaza to Hostels & Medical */}
      <mesh position={[0.2, 0.022, 10.2]} receiveShadow>
        <boxGeometry args={[1.6, 0.03, 12.0]} />
        <meshStandardMaterial color={ARCH_PALETTE.plazaTravertine} roughness={0.9} />
      </mesh>
      <mesh position={[11.8, 0.022, 9.0]} receiveShadow>
        <boxGeometry args={[4.5, 0.03, 1.5]} />
        <meshStandardMaterial color={ARCH_PALETTE.plazaTravertine} roughness={0.9} />
      </mesh>

      {/* Architectural Reflecting Water Pool near Central Library */}
      <group position={[10.5, 0.04, -5.8]}>
        <mesh receiveShadow>
          <boxGeometry args={[3.8, 0.08, 6.2]} />
          <meshStandardMaterial
            color={ARCH_PALETTE.limestoneIvory}
            roughness={0.8}
          />
        </mesh>
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <boxGeometry args={[3.3, 0.05, 5.7]} />
          <meshStandardMaterial
            color={ARCH_PALETTE.waterPool}
            roughness={0.08}
            metalness={0.45}
          />
        </mesh>
      </group>

      {/* Sleek Graphite Campus Streetlamps */}
      {LAMP_POSITIONS.map(([lx, lz], idx) => (
        <group key={idx} position={[lx, 0, lz]}>
          <mesh position={[0, 1.35, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.06, 2.7, 6]} />
            <meshStandardMaterial
              color={ARCH_PALETTE.anodizedGraphite}
              roughness={0.5}
              metalness={0.6}
            />
          </mesh>
          <mesh position={[0, 2.72, 0]}>
            <boxGeometry args={[0.26, 0.07, 0.14]} />
            <meshStandardMaterial
              color={ARCH_PALETTE.interiorWarmGlow}
              emissive={ARCH_PALETTE.interiorWarmGlow}
              emissiveIntensity={0.35}
            />
          </mesh>
        </group>
      ))}

      {/* Multi-Cluster Architectural Landscaping Trees */}
      {TREE_POSITIONS.map(([x, z, scale, sageVariant], idx) => {
        const canopyColor = sageVariant
          ? ARCH_PALETTE.foliageSage
          : ARCH_PALETTE.foliageOlive;
        return (
          <group key={idx} position={[x, 0, z]} scale={scale}>
            <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.12, 0.18, 1.3, 7]} />
              <meshStandardMaterial
                color={ARCH_PALETTE.trunkWarmGrey}
                roughness={0.95}
              />
            </mesh>
            <mesh position={[0, 1.95, 0]} castShadow receiveShadow>
              <dodecahedronGeometry args={[1.0, 1]} />
              <meshStandardMaterial color={canopyColor} roughness={0.9} />
            </mesh>
            <mesh position={[0.42, 1.65, 0.25]} castShadow receiveShadow>
              <dodecahedronGeometry args={[0.62, 1]} />
              <meshStandardMaterial color={canopyColor} roughness={0.9} />
            </mesh>
            <mesh position={[-0.36, 1.75, -0.22]} castShadow receiveShadow>
              <dodecahedronGeometry args={[0.58, 1]} />
              <meshStandardMaterial color={canopyColor} roughness={0.9} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function RoadStrip({
  x,
  z,
  length,
  width,
  horizontal,
}: {
  x: number;
  z: number;
  length: number;
  width: number;
  horizontal: boolean;
}) {
  const dashCount = Math.floor(length / 4.2);
  const start = -length / 2 + 2.1;

  return (
    <group position={[x, 0.01, z]}>
      {/* Raised concrete curb base */}
      <mesh receiveShadow>
        <boxGeometry
          args={
            horizontal ? [length, 0.02, width + 0.35] : [width + 0.35, 0.02, length]
          }
        />
        <meshStandardMaterial color={ARCH_PALETTE.curbConcrete} roughness={0.9} />
      </mesh>
      {/* Asphalt road deck */}
      <mesh position={[0, 0.012, 0]} receiveShadow>
        <boxGeometry
          args={horizontal ? [length, 0.02, width] : [width, 0.02, length]}
        />
        <meshStandardMaterial
          color={ARCH_PALETTE.asphaltRoad}
          roughness={0.88}
          metalness={0.05}
        />
      </mesh>
      {/* Subtle dashed center lane markings */}
      {Array.from({ length: dashCount }).map((_, idx) => {
        const offset = start + idx * 4.2;
        return (
          <mesh
            key={idx}
            position={horizontal ? [offset, 0.024, 0] : [0, 0.024, offset]}
          >
            <boxGeometry args={horizontal ? [1.6, 0.005, 0.1] : [0.1, 0.005, 1.6]} />
            <meshStandardMaterial color={ARCH_PALETTE.roadMarking} roughness={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}
