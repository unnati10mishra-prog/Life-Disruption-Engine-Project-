import { Component, Suspense, useMemo, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

interface GlbBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface GlbBoundaryState {
  hasError: boolean;
}

class GlbErrorBoundary extends Component<GlbBoundaryProps, GlbBoundaryState> {
  constructor(props: GlbBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): GlbBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function LoadedGlbScene({
  modelUrl,
  scale,
}: {
  modelUrl: string;
  scale: number;
}) {
  const { scene } = useGLTF(modelUrl);

  const clonedScene = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);

  return (
    <primitive
      object={clonedScene}
      position={[0, 0.28, 0]}
      scale={[scale, scale, scale]}
    />
  );
}

/**
 * Loads a custom Blender .glb model safely; falls back to procedural architectural
 * massing if the file is loading or unavailable.
 */
export function GlbBuildingModel({
  modelUrl,
  scale = 1,
  fallback,
}: {
  modelUrl: string;
  scale?: number;
  fallback: ReactNode;
}) {
  return (
    <GlbErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedGlbScene modelUrl={modelUrl} scale={scale} />
      </Suspense>
    </GlbErrorBoundary>
  );
}
