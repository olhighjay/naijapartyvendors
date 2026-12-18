/**
 * Admin analytics: vendor engagement + optional GA4 site traffic.
 */
import Link from "next/link";
import { AnalyticsBarChart } from "@/components/admin/AnalyticsBarChart";
import { AnalyticsMetricCard } from "@/components/admin/AnalyticsMetricCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { requirePermission } from "@/lib/auth";
import { getAnalyticsDashboard } from "@/services/analytics-dashboard";

function shortDate(isoDate: string) {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[1]}/${parts[2]}`;
}

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0s";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins <= 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

function formatPercent(rate: number) {
  if (!Number.isFinite(rate)) return "0%";
  // GA bounceRate is 0–1
  const pct = rate <= 1 ? rate * 100 : rate;
  return `${pct.toFixed(1)}%`;
}

function eventLabel(name: string) {
  return name.replace(/_/g, " ");
}

export default async function AdminAnalyticsPage() {
  await requirePermission("analytics.view");
  const data = await getAnalyticsDashboard(28);
  const { ga, vendors, ratings } = data;

  const needsSetup = !data.propertyId || !ga.configured || Boolean(ga.error);

  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            Google Analytics
          </h1>
          <p className="mt-1 text-muted">
            Vendor performance for the last {data.days} days — profile views,
            WhatsApp clicks, and ratings.
          </p>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">
          Vendor engagement
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AnalyticsMetricCard
            label="Profile views"
            value={vendors.profileViewsTotal}
            hint={`Across all vendors · last ${data.days} days`}
          />
          <AnalyticsMetricCard
            label="WhatsApp clicks"
            value={vendors.whatsappClicksTotal}
            hint={`Across all vendors · last ${data.days} days`}
          />
          <AnalyticsMetricCard
            label="Profile views (all time)"
            value={vendors.allTimeProfileViews}
          />
          <AnalyticsMetricCard
            label="WhatsApp clicks (all time)"
            value={vendors.allTimeWhatsappClicks}
          />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <AnalyticsBarChart
            layout="horizontal"
            title="Top 10 profile views by vendor"
            subtitle={`Last ${data.days} days`}
            colorClass="bg-primary"
            points={vendors.topByProfileViews.map((v) => ({
              label: v.businessName,
              value: v.profileViews,
            }))}
          />
          <AnalyticsBarChart
            layout="horizontal"
            title="Top 10 WhatsApp clicks by vendor"
            subtitle={`Last ${data.days} days`}
            colorClass="bg-accent"
            points={vendors.topByWhatsapp.map((v) => ({
              label: v.businessName,
              value: v.whatsappClicks,
            }))}
          />
        </div>
      </section>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 ring-1 ring-border">
          <h2 className="text-base font-semibold text-foreground">
            Top 3 most rated (by number)
          </h2>
          <p className="mt-1 text-xs text-muted">Vendors with the most ratings</p>
          {ratings.topByCount.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No ratings yet.</p>
          ) : (
            <ol className="mt-4 space-y-3 text-sm">
              {ratings.topByCount.map((vendor, index) => (
                <li key={vendor.id} className="flex justify-between gap-3">
                  <span className="min-w-0">
                    <span className="mr-2 tabular-nums text-muted">{index + 1}.</span>
                    <Link
                      href={`/admin/vendors/${vendor.id}`}
                      className="font-medium hover:underline"
                    >
                      {vendor.businessName}
                    </Link>
                  </span>
                  <span className="shrink-0 tabular-nums text-muted">
                    {vendor.ratingCount.toLocaleString()}{" "}
                    {vendor.ratingCount === 1 ? "rating" : "ratings"} ·{" "}
                    {vendor.ratingAverage.toFixed(1)} avg
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-2xl bg-white p-5 ring-1 ring-border">
          <h2 className="text-base font-semibold text-foreground">
            Top 3 most rated (by rating)
          </h2>
          <p className="mt-1 text-xs text-muted">
            Highest average score (ties broken by rating count)
          </p>
          {ratings.topByAverage.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No ratings yet.</p>
          ) : (
            <ol className="mt-4 space-y-3 text-sm">
              {ratings.topByAverage.map((vendor, index) => (
                <li key={vendor.id} className="flex justify-between gap-3">
                  <span className="min-w-0">
                    <span className="mr-2 tabular-nums text-muted">{index + 1}.</span>
                    <Link
                      href={`/admin/vendors/${vendor.id}`}
                      className="font-medium hover:underline"
                    >
                      {vendor.businessName}
                    </Link>
                  </span>
                  <span className="shrink-0 tabular-nums text-muted">
                    {vendor.ratingAverage.toFixed(1)} avg ·{" "}
                    {vendor.ratingCount.toLocaleString()}{" "}
                    {vendor.ratingCount === 1 ? "rating" : "ratings"}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {needsSetup && ga.error ? (
        <div className="mt-10">
          <EmptyState
            variant="generic"
            title="Site traffic (GA4) not connected"
            description={ga.error}
          />
        </div>
      ) : null}

      {!ga.error ? (
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">
                Site traffic (GA4)
              </h2>
              <p className="mt-1 text-sm text-muted">
                Last {data.days} days from Google Analytics. Low early numbers
                are normal until more visitors arrive.
              </p>
            </div>
          </div>

          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <AnalyticsMetricCard
              label="Sessions"
              value={ga.totals.sessions}
              hint="Visits in the selected period"
            />
            <AnalyticsMetricCard
              label="Users"
              value={ga.totals.users}
              hint="Active users"
            />
            <AnalyticsMetricCard
              label="Page views"
              value={ga.totals.pageViews}
              hint="Pages loaded"
            />
            <AnalyticsMetricCard
              label="Bounce rate"
              value={formatPercent(ga.totals.bounceRate)}
              hint="Single-page sessions"
            />
            <AnalyticsMetricCard
              label="Avg. session"
              value={formatDuration(ga.totals.avgSessionDurationSec)}
              hint="Time on site"
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <AnalyticsBarChart
              title="Sessions by day"
              subtitle={`Last ${data.days} days`}
              colorClass="bg-primary"
              emptyMessage="No sessions yet in this period."
              points={ga.daily.map((d) => ({
                label: shortDate(d.date),
                value: d.sessions,
              }))}
            />
            <AnalyticsBarChart
              title="Page views by day"
              subtitle={`Last ${data.days} days`}
              colorClass="bg-accent"
              emptyMessage="No page views yet in this period."
              points={ga.daily.map((d) => ({
                label: shortDate(d.date),
                value: d.pageViews,
              }))}
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <AnalyticsBarChart
              layout="horizontal"
              title="Most visited pages"
              subtitle="By page views"
              colorClass="bg-primary"
              emptyMessage="No page paths yet."
              points={ga.topPages}
            />
            <AnalyticsBarChart
              layout="horizontal"
              title="Where traffic comes from"
              subtitle="Default channel group"
              colorClass="bg-accent"
              emptyMessage="No traffic sources yet."
              points={ga.topSources}
            />
            <AnalyticsBarChart
              layout="horizontal"
              title="Top countries"
              subtitle="By sessions"
              colorClass="bg-primary"
              emptyMessage="No country data yet."
              points={ga.topCountries}
            />
            <AnalyticsBarChart
              layout="horizontal"
              title="Top cities"
              subtitle="By sessions"
              colorClass="bg-accent"
              emptyMessage="No city data yet."
              points={ga.topCities}
            />
          </div>

          {ga.events.length > 0 ? (
            <div className="mt-4">
              <AnalyticsBarChart
                layout="horizontal"
                title="Key site events"
                subtitle="Custom + page_view events"
                colorClass="bg-primary"
                points={ga.events.map((event) => ({
                  label: eventLabel(event.name),
                  value: event.count,
                }))}
              />
            </div>
          ) : null}
        </section>
      ) : null}

      {data.measurementId || data.propertyId ? (
        <p className="mt-8 text-xs text-muted">
          Measurement ID: {data.measurementId || "—"} · Property ID:{" "}
          {data.propertyId || "—"}
        </p>
      ) : null}
    </main>
  );
}
