import type { OperationalStatus } from "../types/lde";

/**
 * Restrained architectural palette and sparse status colours (SRS Section 6.2).
 * Zero neon or saturated glowing colours.
 */
export const ARCH_PALETTE = {
  terrainStone: "#53575d",
  terrainPlinth: "#464a50",
  asphaltRoad: "#2b2f35",
  sidewalkWarmGrey: "#77746e",
  concreteLight: "#b6b1a8",
  concreteMid: "#8e8b84",
  limestoneIvory: "#cbc5ba",
  steelDark: "#383d44",
  glassDark: "#242c35",
  foliageMuted: "#556156",
  trunkWarmGrey: "#5b554e",
  gridLine: "#62676f",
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
