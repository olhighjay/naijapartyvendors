type Point = { label: string; count: number };

type XY = { x: number; y: number };

/** Catmull–Rom → cubic Bézier for a smooth “curly” line. */
function smoothLinePath(points: XY[]) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`;
  if (points.length === 2) {
    return `M ${points[0]!.x} ${points[0]!.y} L ${points[1]!.x} ${points[1]!.y}`;
  }

  let d = `M ${points[0]!.x} ${points[0]!.y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function niceMax(value: number) {
  if (value <= 0) return 100;
  const padded = value * 1.1;
  const pow = 10 ** Math.floor(Math.log10(padded));
  const n = padded / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * pow;
}

export function VendorGrowthChart({ points }: { points: Point[] }) {
  const dataMax = Math.max(0, ...points.map((p) => p.count));
  const yMax = niceMax(dataMax || 100);
  const yTicks = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => Math.round(yMax * t));

  const w = 760;
  const h = 260;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const baselineY = padT + innerH;

  const coords = points.map((p, i) => {
    const x =
      points.length <= 1
        ? padL + innerW / 2
        : padL + (i / (points.length - 1)) * innerW;
    const y = padT + innerH - (p.count / yMax) * innerH;
    return { x, y, ...p };
  });

  const line = smoothLinePath(coords);
  const area =
    coords.length === 0
      ? ""
      : `${line} L ${coords[coords.length - 1]!.x} ${baselineY} L ${coords[0]!.x} ${baselineY} Z`;

  return (
    <section className="rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] ring-1 ring-border/80 sm:p-6">
      <div className="relative flex items-end gap-3 pb-2">
        <div className="relative shrink-0 pb-1">
          <h2 className="text-[15px] font-semibold tracking-tight text-[#1a1f2e]">
            Vendor Growth
          </h2>
          <span className="absolute bottom-0 left-0 h-[3px] w-14 rounded-full bg-[#3fd0e0]" />
        </div>
      </div>

      {points.every((p) => p.count === 0) ? (
        <p className="mt-10 text-sm text-muted">No registrations recorded this year.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="h-52 w-full min-w-[480px] sm:h-60"
            role="img"
            aria-label="Vendor growth by month"
          >
            <defs>
              <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8eb6ff" stopOpacity="0.35" />
                <stop offset="55%" stopColor="#8eb6ff" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#8eb6ff" stopOpacity="0.02" />
              </linearGradient>
              <filter id="dotGlow" x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Horizontal dashed grid + Y labels */}
            {yTicks.map((tick) => {
              const y = padT + innerH - (tick / yMax) * innerH;
              return (
                <g key={`y-${tick}`}>
                  {tick > 0 ? (
                    <line
                      x1={padL}
                      x2={w - padR}
                      y1={y}
                      y2={y}
                      stroke="#d7dbe3"
                      strokeWidth="1"
                      strokeDasharray="4 5"
                    />
                  ) : null}
                  <text
                    x={padL - 10}
                    y={y}
                    textAnchor="end"
                    dominantBaseline={tick === 0 ? "auto" : "middle"}
                    dy={tick === 0 ? "-2" : "0"}
                    fill="#9aa3b2"
                    fontSize="11"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Vertical dashed grid */}
            {coords.map((c) => (
              <line
                key={`v-${c.label}`}
                x1={c.x}
                x2={c.x}
                y1={padT}
                y2={baselineY}
                stroke="#d7dbe3"
                strokeWidth="1"
                strokeDasharray="4 5"
              />
            ))}

            {/* Solid baseline */}
            <line
              x1={padL}
              x2={w - padR}
              y1={baselineY}
              y2={baselineY}
              stroke="#1a1f2e"
              strokeWidth="1.25"
            />

            <path d={area} fill="url(#growthFill)" />
            <path
              d={line}
              fill="none"
              stroke="#7aa2f7"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {coords.map((c) => (
              <g key={`dot-${c.label}`} filter="url(#dotGlow)">
                <circle cx={c.x} cy={c.y} r="7" fill="#7aa2f7" opacity="0.22" />
                <circle
                  cx={c.x}
                  cy={c.y}
                  r="4.5"
                  fill="#ffffff"
                  stroke="#7aa2f7"
                  strokeWidth="2.5"
                />
              </g>
            ))}

            {coords.map((c) => (
              <text
                key={`x-${c.label}`}
                x={c.x}
                y={h - 8}
                textAnchor="middle"
                fill="#9aa3b2"
                fontSize="11"
              >
                {c.label}
              </text>
            ))}
          </svg>
        </div>
      )}
    </section>
  );
}
