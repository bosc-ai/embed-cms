// A dependency-free area/line sparkline rendered as inline SVG. Pure and
// server-renderable — no client JS. Stretches to its container width; the line
// stays crisp via non-scaling-stroke.

export default function MiniAreaChart({
  points,
  color = "#0b6e5c",
  height = 56,
}: {
  points: number[];
  color?: string;
  height?: number;
}) {
  if (points.length === 0) {
    return <div style={{ height }} className="rounded bg-zinc-50" aria-hidden />;
  }

  const w = 320;
  const h = height;
  const pad = 4;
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

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="w-full"
      style={{ height }}
      role="img"
      aria-label="Trend over the last 28 days"
    >
      <path d={area} fill={color} opacity={0.12} />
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
