import type { InfrastructureCategory } from "../../types/lde";

/**
 * Minimalist 1.5px stroke technical SVG icons matching the architectural command centre.
 */
export function BrandEmblem() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="16" height="16" stroke="#c4ae86" strokeWidth="1.4" />
      <path d="M2 12L8 7L13 11L18 6" stroke="#ede8df" strokeWidth="1.4" />
      <circle cx="8" cy="7" r="1.5" fill="#c4ae86" />
      <circle cx="13" cy="11" r="1.5" fill="#ede8df" />
    </svg>
  );
}

export function CategoryIcon({
  category,
  size = 14,
}: {
  category: InfrastructureCategory;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (category) {
    case "power":
      return (
        <svg {...common}>
          <path d="M9 1.5L4 9h4l-1 5.5L12 7H8l1-5.5z" />
        </svg>
      );
    case "water":
      return (
        <svg {...common}>
          <path d="M8 2C8 2 3.5 7 3.5 10a4.5 4.5 0 009 0C12.5 7 8 2 8 2z" />
        </svg>
      );
    case "network":
      return (
        <svg {...common}>
          <circle cx="8" cy="12.5" r="1.3" />
          <path d="M4.8 9.5a4.5 4.5 0 016.4 0M2.5 7a7.8 7.8 0 0111 0" />
        </svg>
      );
    case "medical":
      return (
        <svg {...common}>
          <rect x="2.5" y="2.5" width="11" height="11" rx="1" />
          <path d="M8 5v6M5 8h6" />
        </svg>
      );
    case "hostel":
      return (
        <svg {...common}>
          <path d="M2.5 14V5.5L8 2l5.5 3.5V14M6 14v-3.5h4V14" />
        </svg>
      );
    case "transport":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="10" height="8.5" rx="1.5" />
          <path d="M3 8h10M5 13.5l1-2M11 13.5l-1-2" />
        </svg>
      );
    case "emergency":
      return (
        <svg {...common}>
          <path d="M8 2l5.5 2.2v4c0 3.3-2.3 5.2-5.5 6.3-3.2-1.1-5.5-3-5.5-6.3v-4L8 2z" />
        </svg>
      );
    case "academic":
    default:
      return (
        <svg {...common}>
          <path d="M2 13.5h12M3.5 13.5V6.5h9v7M2.5 6.5L8 3l5.5 3.5" />
        </svg>
      );
  }
}

export function PlayIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      <path d="M2.5 1.8l7.5 4.2-7.5 4.2V1.8z" />
    </svg>
  );
}

export function PauseIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      <rect x="2.5" y="2" width="2.5" height="8" />
      <rect x="7" y="2" width="2.5" height="8" />
    </svg>
  );
}

export function CompassBadge() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="#454e5c" strokeWidth="1.2" />
      <path d="M12 4L14.2 12H9.8L12 4Z" fill="#c4ae86" />
      <path d="M12 20L14.2 12H9.8L12 20Z" fill="#454e5c" />
    </svg>
  );
}
