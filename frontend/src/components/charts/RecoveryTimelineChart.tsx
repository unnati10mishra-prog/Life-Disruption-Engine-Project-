import type { RecoveryTimelinePoint } from "../../types/lde";

interface RecoveryTimelineChartProps {
  primaryLabel: string;
  primaryPoints: RecoveryTimelinePoint[];
  comparisonLabel?: string;
  comparisonPoints?: RecoveryTimelinePoint[];
}

/**
 * Restrained architectural SVG recovery curve showing operational restoration (%)
 * from hour 0 through full modeled recovery.
 */
export function RecoveryTimelineChart({
  primaryLabel,
  primaryPoints,
  comparisonLabel,
  comparisonPoints,
}: RecoveryTimelineChartProps) {
  if (primaryPoints.length === 0) {
    return (
      <div style={{ fontSize: "12px", color: "var(--text-stone-grey)" }}>
        No recovery timeline checkpoints generated for this run.
      </div>
    );
  }

  const width = 680;
  const height = 190;
  const padL = 46;
  const padR = 20;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxHour = Math.max(
    1,
    primaryPoints[primaryPoints.length - 1]?.hour ?? 1,
    comparisonPoints?.[comparisonPoints.length - 1]?.hour ?? 0
  );

  const toX = (hr: number) => padL + (hr / maxHour) * plotW;
  const toY = (score: number) =>
    padT + ((100 - Math.min(100, Math.max(0, score))) / 100) * plotH;

  const buildPath = (pts: RecoveryTimelinePoint[]) =>
    pts
      .map(
        (pt, idx) =>
          `${idx === 0 ? "M" : "L"} ${toX(pt.hour).toFixed(1)} ${toY(pt.operationalScore).toFixed(1)}`
      )
      .join(" ");

  const yTicks = [0, 25, 50, 75, 100];
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((r) =>
    Number((maxHour * r).toFixed(1))
  );

  return (
    <div>
      <div
        style={{
          display: "flex",
          gap: "16px",
          fontSize: "11px",
          fontFamily: "var(--font-mono)",
          color: "var(--text-warm-grey)",
          marginBottom: "8px",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span
            style={{
              width: "14px",
              height: "2px",
              backgroundColor: "var(--status-warning)",
              display: "inline-block",
            }}
          />
          {primaryLabel}
        </span>

        {comparisonPoints && comparisonPoints.length > 0 && comparisonLabel && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span
              style={{
                width: "14px",
                height: "2px",
                backgroundColor: "var(--status-recovered)",
                display: "inline-block",
              }}
            />
            {comparisonLabel}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{
          width: "100%",
          maxWidth: "740px",
          height: "auto",
          backgroundColor: "var(--bg-obsidian)",
          border: "1px solid var(--border-subtle)",
          borderRadius: "var(--radius-sharp)",
        }}
      >
        {yTicks.map((val) => {
          const y = toY(val);
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#2a3038"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                fill="#8b919a"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {val}%
              </text>
            </g>
          );
        })}

        {xTicks.map((hr, idx) => {
          const x = toX(hr);
          return (
            <text
              key={idx}
              x={x}
              y={height - 10}
              textAnchor="middle"
              fill="#8b919a"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {hr}h
            </text>
          );
        })}

        {/* Primary curve */}
        <path
          d={buildPath(primaryPoints)}
          fill="none"
          stroke="#c28e42"
          strokeWidth="2.2"
        />
        {primaryPoints.map((pt, idx) => (
          <circle
            key={`p-${idx}`}
            cx={toX(pt.hour)}
            cy={toY(pt.operationalScore)}
            r="3"
            fill="#c28e42"
          />
        ))}

        {/* Optional comparison curve */}
        {comparisonPoints && comparisonPoints.length > 0 && (
          <>
            <path
              d={buildPath(comparisonPoints)}
              fill="none"
              stroke="#52846b"
              strokeWidth="2.2"
            />
            {comparisonPoints.map((pt, idx) => (
              <circle
                key={`c-${idx}`}
                cx={toX(pt.hour)}
                cy={toY(pt.operationalScore)}
                r="3"
                fill="#52846b"
              />
            ))}
          </>
        )}
      </svg>
    </div>
  );
}
