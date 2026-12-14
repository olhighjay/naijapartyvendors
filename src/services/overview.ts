import { prisma } from "@/services/db";
import { daysAgo } from "@/services/activity";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** Top 4 Category pie palette (largest → smallest), matching the Overview mock. */
const CATEGORY_COLORS = ["#c9b5ef", "#4caf70", "#e8993f", "#e45b5b"] as const;

function startOfMonth(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

function monthKey(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Dashboard metrics matching the Overview mock. */
export async function getDashboardOverview() {
  const now = new Date();
  const since30 = daysAgo(30, now);
  const yearStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const activityStart = startOfMonth(
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)),
  );

  const [
    statusGroups,
    categoryCount,
    approvedByCategory,
    categories,
    clickTotals,
    profileViews30,
    whatsapp30,
    growthVendors,
    activityRows,
    topWhatsappGroups,
  ] = await Promise.all([
    prisma.vendor.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.category.count({ where: { isActive: true } }),
    prisma.vendor.groupBy({
      by: ["categoryId"],
      where: { status: "APPROVED" },
      _count: { _all: true },
    }),
    prisma.category.findMany({
      select: { id: true, name: true, slug: true },
    }),
    prisma.vendor.aggregate({
      _sum: { whatsappClickCount: true, viewCount: true },
      _count: { _all: true },
    }),
    prisma.activityEvent.count({
      where: { type: "PROFILE_VIEW", createdAt: { gte: since30 } },
    }),
    prisma.activityEvent.count({
      where: { type: "WHATSAPP_CLICK", createdAt: { gte: since30 } },
    }),
    prisma.vendor.findMany({
      where: { createdAt: { gte: yearStart } },
      select: { createdAt: true },
    }),
    prisma.activityEvent.findMany({
      where: { createdAt: { gte: activityStart } },
      select: { type: true, createdAt: true },
    }),
    prisma.activityEvent.groupBy({
      by: ["vendorId"],
      where: { type: "WHATSAPP_CLICK", createdAt: { gte: since30 } },
      _count: { _all: true },
    }),
  ]);

  const statusCount = (s: string) =>
    statusGroups.find((g) => g.status === s)?._count._all ?? 0;
  const byStatus = {
    approved: statusCount("APPROVED"),
    pending: statusCount("PENDING"),
    rejected: statusCount("REJECTED"),
    suspended: statusCount("SUSPENDED"),
  };
  const totalVendors = Object.values(byStatus).reduce((a, b) => a + b, 0);

  const nameMap = new Map(categories.map((c) => [c.id, c]));
  const approvedTotal = approvedByCategory.reduce((a, g) => a + g._count._all, 0);
  const topCategories = [...approvedByCategory]
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, 4)
    .map((g, i) => {
      const count = g._count._all;
      const percent = approvedTotal
        ? Math.round((count / approvedTotal) * 1000) / 10
        : 0;
      return {
        id: g.categoryId,
        name: nameMap.get(g.categoryId)?.name ?? "Unknown",
        count,
        percent,
        color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
      };
    });

  // Vendor growth: new registrations per calendar month (year to date)
  const growthMap = new Map<string, number>();
  for (let m = 0; m < 12; m++) {
    growthMap.set(`${now.getUTCFullYear()}-${String(m + 1).padStart(2, "0")}`, 0);
  }
  for (const v of growthVendors) {
    const key = monthKey(v.createdAt);
    if (growthMap.has(key)) growthMap.set(key, (growthMap.get(key) ?? 0) + 1);
  }
  const vendorGrowth = [...growthMap.entries()].map(([key, count]) => {
    const monthIndex = Number(key.split("-")[1]) - 1;
    return { label: MONTH_LABELS[monthIndex] ?? key, count };
  });

  // Contact activity: last 6 months profile + WhatsApp
  const contactMap = new Map<string, { profileViews: number; whatsappClicks: number }>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    contactMap.set(monthKey(d), { profileViews: 0, whatsappClicks: 0 });
  }
  for (const row of activityRows) {
    const key = monthKey(row.createdAt);
    const bucket = contactMap.get(key);
    if (!bucket) continue;
    if (row.type === "PROFILE_VIEW") bucket.profileViews += 1;
    if (row.type === "WHATSAPP_CLICK") bucket.whatsappClicks += 1;
  }
  const contactActivity = [...contactMap.entries()].map(([key, counts]) => {
    const monthIndex = Number(key.split("-")[1]) - 1;
    return {
      label: MONTH_LABELS[monthIndex] ?? key,
      profileViews: counts.profileViews,
      whatsappClicks: counts.whatsappClicks,
      total: counts.profileViews + counts.whatsappClicks,
    };
  });

  const topWhatsapp = [...topWhatsappGroups]
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, 3);

  const topVendors =
    topWhatsapp.length === 0
      ? []
      : await prisma.vendor.findMany({
          where: { id: { in: topWhatsapp.map((g) => g.vendorId) } },
          select: {
            id: true,
            businessName: true,
            slug: true,
            logoPath: true,
            ratingAverage: true,
            ratingCount: true,
          },
        });
  const vendorById = new Map(topVendors.map((v) => [v.id, v]));
  const topPerformingVendors = topWhatsapp.map((g) => {
    const vendor = vendorById.get(g.vendorId);
    return {
      id: g.vendorId,
      businessName: vendor?.businessName ?? "Unknown",
      slug: vendor?.slug ?? "",
      logoPath: vendor?.logoPath ?? null,
      ratingAverage: vendor?.ratingAverage ?? 0,
      ratingCount: vendor?.ratingCount ?? 0,
      whatsappClicks: g._count._all,
    };
  });

  return {
    totalVendors,
    byStatus,
    categoryCount,
    topCategories,
    contactActivity,
    vendorGrowth,
    totals: {
      vendors: totalVendors,
      profileClicks: clickTotals._sum.viewCount ?? 0,
      whatsappClicks: clickTotals._sum.whatsappClickCount ?? 0,
      profileClicksLast30: profileViews30,
      whatsappClicksLast30: whatsapp30,
    },
    topPerformingVendors,
  };
}

export type DashboardOverview = Awaited<ReturnType<typeof getDashboardOverview>>;
