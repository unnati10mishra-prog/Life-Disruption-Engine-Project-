import { QuadraticBezierLine } from "@react-three/drei";
import type { DependencyLink, InfrastructureComponent } from "../types/lde";
import { STATUS_HEX } from "./materials";

interface DependencyOverlay3DProps {
  components: InfrastructureComponent[];
  dependencies: DependencyLink[];
  selectedId: string | null;
  showAll: boolean;
}

/**
 * Draws smooth architectural Bezier leader arcs between dependent components.
 */
export function DependencyOverlay3D({
  components,
  dependencies,
  selectedId,
  showAll,
}: DependencyOverlay3DProps) {
  const byId = new Map(components.map((c) => [c.id, c]));

  const visibleLinks = dependencies.filter((dep) => {
    if (showAll) return true;
    if (!selectedId) return false;
    return dep.sourceId === selectedId || dep.dependentId === selectedId;
  });

  return (
    <group>
      {visibleLinks.map((dep) => {
        const src = byId.get(dep.sourceId);
        const dst = byId.get(dep.dependentId);
        if (!src || !dst) return null;

        const start: [number, number, number] = [
          src.location.x,
          src.location.height + 0.5,
          src.location.z,
        ];
        const end: [number, number, number] = [
          dst.location.x,
          dst.location.height + 0.5,
          dst.location.z,
        ];
        const span = Math.hypot(end[0] - start[0], end[2] - start[2]);
        const midY = Math.max(start[1], end[1]) + Math.min(6.0, 2.0 + span * 0.12);
        const mid: [number, number, number] = [
          (start[0] + end[0]) / 2,
          midY,
          (start[2] + end[2]) / 2,
        ];

        const isHighlighted =
          selectedId === dep.sourceId || selectedId === dep.dependentId;
        const lineColor =
          src.status !== "normal"
            ? STATUS_HEX[src.status]
            : isHighlighted
              ? "#eae6df"
              : "#9ca3ac";

        return (
          <QuadraticBezierLine
            key={dep.id}
            start={start}
            end={end}
            mid={mid}
            color={lineColor}
            lineWidth={isHighlighted ? 2.2 : 1.15}
            transparent
            opacity={isHighlighted ? 0.92 : 0.45}
          />
        );
      })}
    </group>
  );
}
