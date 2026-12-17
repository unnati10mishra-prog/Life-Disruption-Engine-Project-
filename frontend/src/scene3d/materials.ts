import * as THREE from "three";
import type { OperationalStatus } from "../types/lde";

/**
 * Rich, natural architectural materials palette (zero neon, zero cartoon tones).
 * Combines terracotta brick, sandstone, limestone, cedar timber, slate steel,
 * anodized graphite, and natural landscaping greens.
 */
export const ARCH_PALETTE = {
  // Terrain & Site
  terrainTurf: "#4b5a46",
  terrainTurfAlt: "#55644e",
  terrainStone: "#5a5d61",
  terrainPlinth: "#4b4e53",
  asphaltRoad: "#292c31",
  roadMarking: "#cfc9be",
  curbConcrete: "#7d7b76",
  plazaTravertine: "#9c9385",
  plazaBorder: "#7a7267",
  waterPool: "#2e4852",

  // Architectural Facades
  terracottaBrick: "#8d5347",
  sandstoneWarm: "#c6b9a4",
  limestoneIvory: "#d8d1c4",
  medicalCladding: "#dddad2",
  cedarTimber: "#876347",
  concreteLight: "#b4afa6",
  concreteMid: "#7d8085",
  slateBlueSteel: "#4b5f6e",
  anodizedGraphite: "#323840",
  steelDark: "#383e46",
  bronzeMullion: "#8a6849",
  glassCurtain: "#253442",
  glassSkylight: "#354b5c",
  interiorWarmGlow: "#d9b67e",

  // Landscaping
  foliageOlive: "#4d5f46",
  foliageSage: "#5e6e54",
  trunkWarmGrey: "#5b5147",
  gridLine: "#666b73",
  selectionRing: "#eae6df",
} as const;

export const STATUS_HEX: Record<OperationalStatus, string> = {
  normal: "#7a8087", // Neutral grey
  warning: "#b8873d", // Muted amber
  disrupted: "#a64b44", // Subdued brick red
  recovered: "#4c7a63", // Restrained green
};

export function getStatusLabel(status: OperationalStatus): string {
  switch (status) {
    case "normal":
      return "Normal";
    case "warning":
      return "Warning / Degraded";
    case "disrupted":
      return "Disrupted";
    case "recovered":
      return "Mitigated / Recovered";
  }
}

// Cached procedural CanvasTextures so materials look crisp without external image downloads
let cachedGlassTex: THREE.CanvasTexture | null = null;
let cachedBrickTex: THREE.CanvasTexture | null = null;
let cachedTurfTex: THREE.CanvasTexture | null = null;

export function getCurtainWallTexture(): THREE.CanvasTexture {
  if (cachedGlassTex) return cachedGlassTex;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  // Subtle vertical sky-to-ground glass reflection gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "#3a5064");
  grad.addColorStop(0.55, "#263644");
  grad.addColorStop(1, "#1b2630");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Warm interior floor hint on lower half of panes
  ctx.fillStyle = "rgba(218, 182, 124, 0.14)";
  for (let x = 8; x < 128; x += 32) {
    ctx.fillRect(x, 68, 18, 44);
  }

  // Crisp anodized aluminum mullions
  ctx.fillStyle = "#1a1f25";
  for (let x = 0; x <= 128; x += 32) {
    ctx.fillRect(x, 0, 3, 128);
  }
  ctx.fillRect(0, 0, 128, 4);
  ctx.fillRect(0, 62, 128, 3);
  ctx.fillRect(0, 124, 128, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedGlassTex = tex;
  return tex;
}

export function getMasonryTexture(baseHex: string): THREE.CanvasTexture {
  if (cachedBrickTex && baseHex === ARCH_PALETTE.terracottaBrick) {
    return cachedBrickTex;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle architectural stone/brick coursing
  ctx.fillStyle = "rgba(20, 18, 16, 0.10)";
  for (let y = 0; y < 128; y += 16) {
    ctx.fillRect(0, y, 128, 1.5);
    const offset = (y / 16) % 2 === 0 ? 0 : 16;
    for (let x = offset; x < 128; x += 32) {
      ctx.fillRect(x, y, 1.5, 16);
    }
  }
  // Gentle tonal variation across blocks
  ctx.fillStyle = "rgba(255, 248, 236, 0.05)";
  ctx.fillRect(0, 16, 32, 16);
  ctx.fillRect(64, 48, 32, 16);
  ctx.fillRect(32, 96, 32, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (baseHex === ARCH_PALETTE.terracottaBrick) {
    cachedBrickTex = tex;
  }
  return tex;
}

export function getTurfTexture(): THREE.CanvasTexture {
  if (cachedTurfTex) return cachedTurfTex;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = ARCH_PALETTE.terrainTurf;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle natural mowing strips & organic grain
  ctx.fillStyle = "rgba(255, 255, 240, 0.035)";
  ctx.fillRect(0, 0, 32, 128);
  ctx.fillRect(64, 0, 32, 128);

  ctx.fillStyle = "rgba(20, 28, 18, 0.06)";
  for (let i = 0; i < 140; i++) {
    const rx = (i * 37) % 126;
    const ry = (i * 53) % 126;
    ctx.fillRect(rx, ry, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTurfTex = tex;
  return tex;
}
