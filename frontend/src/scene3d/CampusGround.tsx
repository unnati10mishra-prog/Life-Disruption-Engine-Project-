import { ARCH_PALETTE } from "./materials";

interface CampusGroundProps {
  showGrid: boolean;
  onClearSelection: () => void;
}

const TREE_POSITIONS: [number, number, number][] = [
  [-11, -7, 1.0],
  [-11, 2, 0.85],
  [9, -11, 0.95],
  [10, 2, 1.1],
  [-10, 19, 0.9],
  [0, 8, 1.0],
  [21, 3, 0.95],
  [-23, 3, 0.85],
];

/**
 * Architectural terrain, charcoal asphalt roads, walkways, and muted massing trees.
 */
export function CampusGround({
  showGrid,
  onClearSelection,
}: CampusGroundProps) {
  return (
    <group>
      {/* Main matte stone-grey site slab */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.02, 2]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onClearSelection();
        }}
      >
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.terrainStone}
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>

      {/* Subtle architectural reference grid */}
      {showGrid && (
        <gridHelper
          args={[76, 38, ARCH_PALETTE.gridLine, "#494d53"]}
          position={[0, 0.005, 2]}
        />
      )}

      {/* Primary East-West and North-South campus asphalt roads */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 3.5]}
        receiveShadow
      >
        <planeGeometry args={[54, 3.6]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.asphaltRoad}
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-10.5, 0.012, 2]}
        receiveShadow
      >
        <planeGeometry args={[3.4, 48]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.asphaltRoad}
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[9.5, 0.012, 1]}
        receiveShadow
      >
        <planeGeometry args={[2.8, 42]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.asphaltRoad}
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>

      {/* Central pedestrian plaza (warm grey stone) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[3, 0.016, -2]}
        receiveShadow
      >
        <planeGeometry args={[17, 13]} />
        <meshStandardMaterial
          color={ARCH_PALETTE.sidewalkWarmGrey}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>

      {/* Desaturated architectural scale-model trees */}
      {TREE_POSITIONS.map(([x, z, scale], idx) => (
        <group key={idx} position={[x, 0, z]} scale={scale}>
          <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.14, 0.18, 1.2, 8]} />
            <meshStandardMaterial
              color={ARCH_PALETTE.trunkWarmGrey}
              roughness={0.95}
            />
          </mesh>
          <mesh position={[0, 1.9, 0]} castShadow receiveShadow>
            <dodecahedronGeometry args={[1.05, 1]} />
            <meshStandardMaterial
              color={ARCH_PALETTE.foliageMuted}
              roughness={0.88}
              metalness={0.0}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
