"use client";

export type DonutSlice = {
  id: string;
  color: string;
  value: number;
};

const RADIUS = 70;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function Donut({
  slices,
  label,
  centerValue,
  centerLabel,
  activeId,
  onActiveChange,
  className = "w-full max-w-[220px]",
}: {
  slices: DonutSlice[];
  /** Texte alternatif du graphique. */
  label: string;
  centerValue: string;
  centerLabel: string;
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
  className?: string;
}) {
  const total = slices.reduce((a, s) => a + s.value, 0) || 1;
  const arcs = slices.map((s, i) => {
    const before = slices
      .slice(0, i)
      .reduce((a, x) => a + (x.value / total) * CIRCUMFERENCE, 0);
    return { slice: s, len: (s.value / total) * CIRCUMFERENCE, before };
  });
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={label}
      className={`h-auto ${className}`}
    >
      {arcs.map(({ slice: s, len, before }) => {
        const shown = Math.max(len - 1.5, 0.5);
        const offset = -before;
        const active = activeId === s.id;
        return (
          <circle
            key={s.id}
            cx="100"
            cy="100"
            r={RADIUS}
            transform="rotate(-90 100 100)"
            onMouseEnter={() => onActiveChange(s.id)}
            onMouseLeave={() => onActiveChange(null)}
            onClick={() => onActiveChange(s.id)}
            style={{
              fill: "none",
              stroke: s.color,
              strokeWidth: active ? 44 : 36,
              strokeDasharray: `${shown} ${CIRCUMFERENCE - shown}`,
              strokeDashoffset: offset,
              opacity: activeId === null || active ? 1 : 0.25,
              cursor: "pointer",
              transition: "opacity 120ms, stroke-width 120ms",
            }}
          />
        );
      })}
      <text
        x="100"
        y="97"
        textAnchor="middle"
        className="fill-ink font-display"
        style={{ fontSize: 26, fontWeight: 700 }}
      >
        {centerValue}
      </text>
      <text
        x="100"
        y="116"
        textAnchor="middle"
        className="fill-muted"
        style={{ fontSize: 10 }}
      >
        {centerLabel}
      </text>
    </svg>
  );
}
