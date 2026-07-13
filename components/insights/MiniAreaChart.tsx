// A dependency-free area/line chart rendered as inline SVG. Pure and
// server-renderable — no client JS. Stretches to its container width; the line
// stays crisp via non-scaling-stroke. Used for both KPI sparklines (small
// height) and the larger trend charts.

export default function MiniAreaChart({
  points,
  color = "#22a45d",
  height = 44,
  baseline = false,
}: {
  points: number[];
  color?: string;
  height?: number;
  baseline?: boolean;
}) {
  if (points.length === 0) {
    return <div style={{ height }} className="rounded-md bg-[#f4f4f5]" aria-hidden />;
  }

  const w = 320;
  const h = height;
  const pad = 3;
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const range = max - min || 1;
  const step = points.length > 1 ? (w - pad * 2) / (points.length - 1) : 0;

  const xy = points.map(
    (v, i) =>
      [pad + i * step, h - pad - ((v - min) / range) * (h - pad * 2)] as const,
  );
  const line = xy
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  const [ex, ey] = xy[xy.length - 1];
  const area = `${line} L${ex.toFixed(1)} ${h - pad} L${xy[0][0].toFixed(1)} ${h - pad} Z`;
  const gid = `g-${color.replace("#", "")}-${h}`;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="w-full"
      style={{ height }}
      role="img"
      aria-label="Trend"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.16" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {baseline && (
        <line
          x1={pad}
          y1={h - pad}
          x2={w - pad}
          y2={h - pad}
          stroke="#ececec"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      )}
      <path d={area} fill={`url(#${gid})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={ex} cy={ey} r={2.75} fill={color} />
    </svg>
  );
}
