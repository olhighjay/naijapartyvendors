type Point = {
  label: string;
  total: number;
  profileViews: number;
  whatsappClicks: number;
};

function formatTick(value: number) {
  if (value >= 1000) return `${Math.round(value / 1000)}k`;
  return String(value);
}

export function ContactActivityChart({ points }: { points: Point[] }) {
  const max = Math.max(1, ...points.map((p) => p.total));
  // Top → bottom; 0 is the baseline
  const ticks = [
    { value: max, top: "0%" },
    { value: Math.round(max * 0.75), top: "25%" },
    { value: Math.round(max * 0.5), top: "50%" },
    { value: Math.round(max * 0.25), top: "75%" },
    { value: 0, top: "100%" },
  ];

  return (
    <section className="flex h-full flex-col rounded-2xl bg-[#eaf1ff] p-5 shadow-[0_1px_3px_rgba(16,24,40,0.04)] ring-1 ring-[#d5e2ff] sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-foreground sm:text-sm">
            Vendor Contact Activity
          </h2>
          <p className="mt-1 text-xs text-muted">Profile views + WhatsApp clicks</p>
        </div>
        <button
          type="button"
          className="rounded-md p-1 text-muted transition hover:bg-black/5"
          aria-label="Contact activity options"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
            <circle cx="12" cy="5" r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="12" cy="19" r="1.5" />
          </svg>
        </button>
      </div>

      {points.every((p) => p.total === 0) ? (
        <p className="mt-10 text-sm text-muted">No contact activity in this period.</p>
      ) : (
        <div className="mt-5 flex flex-1 flex-col">
          <div className="flex gap-2 sm:gap-3">
            <div className="relative h-44 w-8 shrink-0 text-[10px] tabular-nums text-muted sm:h-52 sm:w-9">
              {ticks.map((tick) => (
                <span
                  key={`tick-${tick.top}-${tick.value}`}
                  className="absolute right-0 leading-none"
                  style={{
                    top: tick.top,
                    // 0 sits on the chart baseline; other ticks center on their grid line
                    transform:
                      tick.value === 0 ? "translateY(-100%)" : "translateY(-50%)",
                  }}
                >
                  {formatTick(tick.value)}
                </span>
              ))}
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="relative h-44 border-b border-[#c9d7f5]/70 sm:h-52">
                <div className="absolute inset-0 flex items-end gap-1.5 sm:gap-2.5">
                  {points.map((point) => {
                    const heightPct =
                      point.total <= 0 ? 0 : Math.max(2, (point.total / max) * 100);
                    return (
                      <div
                        key={point.label}
                        className="flex h-full min-w-0 flex-1 items-end justify-center"
                        title={`${point.label}: ${point.total.toLocaleString()}`}
                      >
                        {heightPct > 0 ? (
                          <div
                            className="w-full max-w-[36px] rounded-t-lg bg-[#5b8def] shadow-[0_4px_10px_rgba(91,141,239,0.35)]"
                            style={{ height: `${heightPct}%` }}
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2 flex gap-1.5 sm:gap-2.5">
                {points.map((point) => (
                  <span
                    key={`label-${point.label}`}
                    className="min-w-0 flex-1 truncate text-center text-[10px] text-muted"
                  >
                    {point.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
