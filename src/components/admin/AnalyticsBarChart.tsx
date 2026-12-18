/**
 * Simple CSS bar chart for analytics series (no chart library).
 * Use layout="horizontal" when labels are categories (e.g. vendor names).
 */
type Point = { label: string; value: number };

export function AnalyticsBarChart({
  title,
  points,
  colorClass = "bg-primary",
  layout = "vertical",
  subtitle,
  emptyMessage = "No data for this period.",
}: {
  title: string;
  points: Point[];
  colorClass?: string;
  layout?: "vertical" | "horizontal";
  subtitle?: string;
  emptyMessage?: string;
}) {
  const hasValues = points.some((p) => p.value > 0);
  const max = Math.max(1, ...points.map((p) => p.value));

  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-border">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {subtitle ? <p className="mt-1 text-xs text-muted">{subtitle}</p> : null}
      {points.length === 0 || !hasValues ? (
        <p className="mt-6 text-sm text-muted">{emptyMessage}</p>
      ) : layout === "horizontal" ? (
        <ul className="mt-5 space-y-3">
          {points.map((point) => {
            const width = Math.max(6, Math.round((point.value / max) * 100));
            return (
              <li
                key={point.label}
                className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto] sm:gap-3"
              >
                <span
                  className="truncate text-sm font-medium text-foreground"
                  title={point.label}
                >
                  {point.label}
                </span>
                <div className="h-2.5 overflow-hidden rounded-full bg-border/80">
                  <div
                    className={`h-full rounded-full ${colorClass}`}
                    style={{ width: `${width}%` }}
                    title={`${point.label}: ${point.value.toLocaleString()}`}
                  />
                </div>
                <span className="min-w-[2.5rem] text-right text-sm tabular-nums text-muted">
                  {point.value.toLocaleString()}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <>
          <div className="mt-5 flex h-44 items-end gap-px sm:gap-1">
            {points.map((point, index) => {
              const height =
                point.value > 0
                  ? Math.max(8, Math.round((point.value / max) * 100))
                  : 0;
              return (
                <div
                  key={`${point.label}-${index}`}
                  className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
                  title={`${point.label}: ${point.value.toLocaleString()}`}
                >
                  <span className="hidden h-3 text-[9px] tabular-nums text-muted sm:block">
                    {point.value > 0 ? point.value : ""}
                  </span>
                  <div className="flex h-36 w-full items-end justify-center">
                    {height > 0 ? (
                      <div
                        className={`w-full max-w-[14px] rounded-t-sm ${colorClass}`}
                        style={{ height: `${height}%` }}
                      />
                    ) : (
                      <div className="h-px w-full max-w-[14px] bg-border/70" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted">
            <span>{points[0]?.label}</span>
            <span>{points[points.length - 1]?.label}</span>
          </div>
        </>
      )}
    </section>
  );
}
