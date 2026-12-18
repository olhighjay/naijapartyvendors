import { CategoryDonut } from "@/components/admin/dashboard/CategoryDonut";
import { ContactActivityChart } from "@/components/admin/dashboard/ContactActivityChart";
import {
  DashboardStatCard,
  type StatTone,
} from "@/components/admin/dashboard/DashboardStatCard";
import { TopPerformingVendors } from "@/components/admin/dashboard/TopPerformingVendors";
import { VendorGrowthChart } from "@/components/admin/dashboard/VendorGrowthChart";
import { SupportDashboard } from "@/components/admin/SupportDashboard";
import { requireAdmin } from "@/lib/auth";
import { getDashboardOverview } from "@/services/overview";
import { getSupportDashboardOverview } from "@/services/support-dashboard";
import { hasPermission } from "@/utils/admin-permissions";

function MetricTile({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl bg-white px-5 py-6 shadow-[0_1px_3px_rgba(16,24,40,0.05)] ring-1 ring-white/80 sm:px-6 sm:py-7">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-2 font-display text-4xl font-semibold tracking-tight tabular-nums text-foreground sm:text-5xl">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

export default async function AdminOverviewPage() {
  const admin = await requireAdmin();
  const firstName = admin.name.trim().split(/\s+/)[0] || "Admin";
  const lastName = admin.name.trim().split(/\s+/)[1] || "";

  if (hasPermission(admin.role, "dashboard.support") && !hasPermission(admin.role, "dashboard.full")) {
    const metrics = await getSupportDashboardOverview();
    return <SupportDashboard firstName={firstName} metrics={metrics} />;
  }

  const metrics = await getDashboardOverview();

  const kpiCards: Array<{
    label: string;
    value: number;
    hint: string;
    iconSrc: string;
    tone: StatTone;
    actionHref?: string;
    actionLabel?: string;
  }> = [
    {
      label: "Total Vendors",
      value: metrics.totalVendors,
      hint: "All registered vendors",
      iconSrc: "/icons/total_vendors.svg",
      tone: "pink",
    },
    {
      label: "Published Vendors",
      value: metrics.byStatus.approved,
      hint: "Live on the platform",
      iconSrc: "/icons/published_vendors.svg",
      tone: "purple",
    },
    {
      label: "Pending Approvals",
      value: metrics.byStatus.pending,
      hint: "Awaiting review",
      iconSrc: "/icons/pending_approvals.svg",
      tone: "lavender",
    },
    {
      label: "Suspended",
      value: metrics.byStatus.suspended,
      hint: "Currently suspended",
      iconSrc: "/icons/suspended.svg",
      tone: "orange",
    },
    {
      label: "Categories",
      value: metrics.categoryCount,
      hint: "Available categories",
      iconSrc: "/icons/categories.svg",
      tone: "teal",
      actionHref: "/admin/categories/new",
      actionLabel: "Add category",
    },
  ];

  return (
    <main className="mx-auto w-full max-w-[1400px]">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Hey, {firstName === "Super" && lastName === "Admin" ? "Super Admin" : firstName} 👋🏽
        </h1>
        <p className="mt-1 text-sm text-muted sm:text-base">
          Let&apos;s do some tasks today.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
        {kpiCards.map((card) => (
          <DashboardStatCard
            key={card.label}
            label={card.label}
            value={card.value}
            hint={card.hint}
            iconSrc={card.iconSrc}
            tone={card.tone}
            actionHref={card.actionHref}
            actionLabel={card.actionLabel}
          />
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:mt-6 lg:grid-cols-2 lg:gap-5">
        <CategoryDonut slices={metrics.topCategories} />
        <ContactActivityChart points={metrics.contactActivity} />
      </div>

      <div className="mt-4 lg:mt-5">
        <VendorGrowthChart points={metrics.vendorGrowth} />
      </div>

      <div className="mt-4 rounded-2xl bg-[#eaf1ff] p-3 sm:p-4 lg:mt-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <MetricTile label="Total Vendors" value={metrics.totals.vendors} />
          <MetricTile
            label="Total Profile Clicks"
            value={metrics.totals.profileClicks}
          />
          <MetricTile
            label="Total WhatsApp Clicks"
            value={metrics.totals.whatsappClicks}
          />
        </div>
      </div>

      <div className="mt-4 max-w-xl lg:mt-5">
        <TopPerformingVendors vendors={metrics.topPerformingVendors} />
      </div>
    </main>
  );
}
