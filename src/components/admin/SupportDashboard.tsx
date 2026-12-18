/**
 * Home dashboard for the Support role.
 */
import Link from "next/link";
import type { SupportDashboardOverview } from "@/services/support-dashboard";

function StatCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: number;
  hint: string;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-2 font-display text-4xl font-semibold tracking-tight tabular-nums text-foreground">
        {value.toLocaleString()}
      </p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="rounded-2xl bg-white px-5 py-6 shadow-[0_1px_3px_rgba(16,24,40,0.05)] ring-1 ring-border transition hover:ring-primary/30"
      >
        {body}
      </Link>
    );
  }

  return (
    <div className="rounded-2xl bg-white px-5 py-6 shadow-[0_1px_3px_rgba(16,24,40,0.05)] ring-1 ring-border">
      {body}
    </div>
  );
}

export function SupportDashboard({
  firstName,
  metrics,
}: {
  firstName: string;
  metrics: SupportDashboardOverview;
}) {
  return (
    <main className="mx-auto w-full max-w-[1100px]">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Hey, {firstName} 👋🏽
        </h1>
        <p className="mt-1 text-sm text-muted sm:text-base">
          Manage customer support tickets and look up vendor listings.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Needs reply"
          value={metrics.needsReply}
          hint="Waiting on support"
          href="/admin/support?status=AWAITING_SUPPORT"
        />
        <StatCard
          label="Awaiting customer"
          value={metrics.awaitingCustomer}
          hint="Waiting on customer"
          href="/admin/support?status=AWAITING_CUSTOMER"
        />
        <StatCard
          label="Open tickets"
          value={metrics.openTickets}
          hint="Not closed"
          href="/admin/support"
        />
        <StatCard
          label="Closed"
          value={metrics.closed}
          hint="Resolved tickets"
          href="/admin/support?status=CLOSED"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Live vendors"
          value={metrics.liveVendors}
          hint="Approved public listings (read-only)"
          href="/admin/vendors?status=active"
        />
        <div className="flex flex-col justify-center gap-3 rounded-2xl bg-[#fff9ef] px-5 py-6 ring-1 ring-border">
          <p className="text-sm font-semibold text-foreground">Quick links</p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/support"
              className="inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              Open support inbox
            </Link>
            <Link
              href="/admin/vendors"
              className="inline-flex h-10 items-center rounded-full border border-border bg-white px-4 text-sm font-semibold text-foreground"
            >
              Browse vendors
            </Link>
            <Link
              href="/admin/ratings"
              className="inline-flex h-10 items-center rounded-full border border-border bg-white px-4 text-sm font-semibold text-foreground"
            >
              View ratings
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
