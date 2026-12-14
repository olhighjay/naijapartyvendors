type Slice = {
  name: string;
  percent: number;
  color: string;
  count: number;
};

const DEPTH = 16;
const CX = 160;
const CY = 145;
const R = 120;

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function slicePath(
  cx: number,
  cy: number,
  r: number,
  start: number,
  end: number,
) {
  const span = Math.min(359.999, Math.max(0.001, end - start));
  if (span >= 359.9) {
    return [
      `M ${cx} ${cy - r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy + r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy - r}`,
      "Z",
    ].join(" ");
  }
  const large = span > 180 ? 1 : 0;
  const s = polar(cx, cy, r, start);
  const e = polar(cx, cy, r, start + span);
  return `M ${cx} ${cy} L ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y} Z`;
}

/** Outer rim wall for the lower half of a slice (3D thickness). */
function rimWall(
  cx: number,
  cy: number,
  r: number,
  start: number,
  end: number,
  depth: number,
) {
  const span = end - start;
  if (span <= 0) return "";
  const steps = Math.max(4, Math.ceil(span / 4));
  const top: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const a = start + (span * i) / steps;
    top.push(polar(cx, cy, r, a));
  }
  const bottom = top.map((p) => ({ x: p.x, y: p.y + depth }));
  const d = [
    `M ${top[0]!.x} ${top[0]!.y}`,
    ...top.slice(1).map((p) => `L ${p.x} ${p.y}`),
    `L ${bottom[bottom.length - 1]!.x} ${bottom[bottom.length - 1]!.y}`,
    ...bottom
      .slice()
      .reverse()
      .slice(1)
      .map((p) => `L ${p.x} ${p.y}`),
    "Z",
  ].join(" ");
  return d;
}

function darken(hex: string, amount = 0.28) {
  const raw = hex.replace("#", "");
  const n =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  const num = Number.parseInt(n, 16);
  const r = Math.max(0, Math.round(((num >> 16) & 255) * (1 - amount)));
  const g = Math.max(0, Math.round(((num >> 8) & 255) * (1 - amount)));
  const b = Math.max(0, Math.round((num & 255) * (1 - amount)));
  return `rgb(${r}, ${g}, ${b})`;
}

function shortName(name: string) {
  if (name.length <= 14) return name;
  return `${name.slice(0, 12)}…`;
}

function formatPercent(percent: number) {
  return Number.isInteger(percent) ? `${percent}%` : `${percent.toFixed(1)}%`;
}

export function CategoryDonut({ slices }: { slices: Slice[] }) {
  const totalPercent = slices.reduce((a, s) => a + s.percent, 0) || 100;

  let cursor = 0;
  const arcs = slices.map((slice) => {
    const span = (slice.percent / totalPercent) * 360;
    const start = cursor;
    const end = cursor + span;
    cursor = end;
    const mid = start + span / 2;
    const label = polar(CX, CY, R * 0.55, mid);
    return { ...slice, start, end, mid, label, span };
  });

  // Sort walls so front-facing (lower) segments paint last / look solid
  const walls = arcs
    .map((arc) => {
      // Clamp wall to angles that face downward (visible thickness)
      const wallStart = Math.max(arc.start, 15);
      const wallEnd = Math.min(arc.end, 165);
      if (wallEnd <= wallStart) return null;
      return {
        name: arc.name,
        d: rimWall(CX, CY, R, wallStart, wallEnd, DEPTH),
        fill: darken(arc.color, 0.3),
        mid: (wallStart + wallEnd) / 2,
      };
    })
    .filter((w): w is NonNullable<typeof w> => Boolean(w?.d))
    .sort((a, b) => a.mid - b.mid);

  return (
    <section className="flex h-full flex-col rounded-[1.25rem] bg-[#fff7d9] p-5 shadow-[0_1px_3px_rgba(16,24,40,0.04)] ring-1 ring-[#f0e6b8] sm:p-6">
      <div className="relative flex items-end gap-3 pb-2">
        <div className="relative shrink-0 pb-1">
          <h2 className="text-[15px] font-semibold tracking-tight text-[#1a1f2e]">
            Top 4 Category
          </h2>
          <span className="absolute bottom-0 left-0 h-[3px] w-9 rounded-full bg-[#3fd0e0]" />
        </div>
        <div className="mb-[5px] h-px min-w-0 flex-1 bg-[#e4dcc0]/90" />
      </div>

      {slices.length === 0 ? (
        <p className="mt-10 text-sm text-muted">No approved vendors yet.</p>
      ) : (
        <div className="mt-3 flex flex-1 items-center justify-center py-2">
          <svg
            viewBox={`0 0 320 ${290 + DEPTH}`}
            className="h-auto w-full max-w-[340px] drop-shadow-[0_12px_20px_rgba(90,70,20,0.12)]"
            role="img"
            aria-label="Top 4 categories pie chart"
          >
            {/* Recessed underside for thickness */}
            {arcs.map((arc) => (
              <path
                key={`under-${arc.name}`}
                d={slicePath(CX, CY + DEPTH, R, arc.start, arc.end)}
                fill={darken(arc.color, 0.38)}
              />
            ))}

            {/* Outer rim walls */}
            {walls.map((wall) => (
              <path key={`wall-${wall.name}`} d={wall.d} fill={wall.fill} />
            ))}

            {/* Top face */}
            {arcs.map((arc) => (
              <path
                key={`top-${arc.name}`}
                d={slicePath(CX, CY, R, arc.start, arc.end)}
                fill={arc.color}
                stroke="rgba(255,247,217,0.65)"
                strokeWidth="1.25"
              />
            ))}

            {/* Soft highlight across the top of the disc */}
            <ellipse
              cx={CX}
              cy={CY - R * 0.15}
              rx={R * 0.72}
              ry={R * 0.28}
              fill="url(#pieHighlight)"
              opacity="0.22"
              style={{ pointerEvents: "none" }}
            />
            <defs>
              <linearGradient id="pieHighlight" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>

            {arcs.map((arc) => {
              if (arc.percent < 3) return null;
              const showName = arc.span >= 24;
              return (
                <text
                  key={`label-${arc.name}`}
                  x={arc.label.x}
                  y={arc.label.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#ffffff"
                  style={{ pointerEvents: "none" }}
                >
                  {showName ? (
                    <tspan
                      x={arc.label.x}
                      dy="-0.6em"
                      fontSize="11"
                      fontWeight="500"
                    >
                      {shortName(arc.name)}
                    </tspan>
                  ) : null}
                  <tspan
                    x={arc.label.x}
                    dy={showName ? "1.3em" : "0"}
                    fontSize={showName ? "16" : "12"}
                    fontWeight="700"
                  >
                    {formatPercent(arc.percent)}
                  </tspan>
                </text>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}
