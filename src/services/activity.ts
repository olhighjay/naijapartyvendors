import { prisma } from "@/services/db";

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysAgo(days: number, now: Date = new Date()) {
  return new Date(now.getTime() - days * DAY_MS);
}

/**
 * Count a profile open. Only APPROVED vendors are counted. Refreshes count
 * again by design (SDD §10). Returns false when nothing was recorded.
 */
export async function recordProfileView(vendorId: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const res = await tx.vendor.updateMany({
      where: { id: vendorId, status: "APPROVED" },
      data: { viewCount: { increment: 1 } },
    });
    if (res.count === 0) return false;
    await tx.activityEvent.create({ data: { vendorId, type: "PROFILE_VIEW" } });
    return true;
  });
}

/**
 * Count a WhatsApp enquiry click and return what is needed to build the link,
 * or null if the vendor is not approved.
 */
export async function recordWhatsappClick(vendorId: string) {
  return prisma.$transaction(async (tx) => {
    const res = await tx.vendor.updateMany({
      where: { id: vendorId, status: "APPROVED" },
      data: { whatsappClickCount: { increment: 1 } },
    });
    if (res.count === 0) return null;
    await tx.activityEvent.create({ data: { vendorId, type: "WHATSAPP_CLICK" } });
    return tx.vendor.findUnique({
      where: { id: vendorId },
      select: { id: true, slug: true, businessName: true, whatsappNumber: true },
    });
  });
}

/** Last-N-days activity (default 30) from ActivityEvent rows. */
export async function getActivityOverview(days = 30) {
  const since = daysAgo(days);
  const groups = await prisma.activityEvent.groupBy({
    by: ["type"],
    where: { createdAt: { gte: since } },
    _count: { _all: true },
  });
  const count = (type: "PROFILE_VIEW" | "WHATSAPP_CLICK") =>
    groups.find((g) => g.type === type)?._count._all ?? 0;

  const totals = await prisma.vendor.aggregate({
    _sum: { viewCount: true, whatsappClickCount: true },
  });

  return {
    days,
    since,
    profileViews: count("PROFILE_VIEW"),
    whatsappClicks: count("WHATSAPP_CLICK"),
    allTimeProfileViews: totals._sum.viewCount ?? 0,
    allTimeWhatsappClicks: totals._sum.whatsappClickCount ?? 0,
  };
}

/** Per-vendor last-N-days activity, for a vendor detail screen. */
export async function getVendorActivity(vendorId: string, days = 30) {
  const since = daysAgo(days);
  const groups = await prisma.activityEvent.groupBy({
    by: ["type"],
    where: { vendorId, createdAt: { gte: since } },
    _count: { _all: true },
  });
  return {
    days,
    profileViews: groups.find((g) => g.type === "PROFILE_VIEW")?._count._all ?? 0,
    whatsappClicks: groups.find((g) => g.type === "WHATSAPP_CLICK")?._count._all ?? 0,
  };
}

export type ActivityDailyPoint = {
  date: string; // YYYY-MM-DD
  profileViews: number;
  whatsappClicks: number;
};

/** Daily profile views / WhatsApp clicks for charts (default last 28 days). */
export async function getActivityDailySeries(days = 28): Promise<ActivityDailyPoint[]> {
  const since = daysAgo(days);
  const rows = await prisma.activityEvent.findMany({
    where: { createdAt: { gte: since } },
    select: { type: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  const map = new Map<string, { profileViews: number; whatsappClicks: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const d = daysAgo(i);
    const key = d.toISOString().slice(0, 10);
    map.set(key, { profileViews: 0, whatsappClicks: 0 });
  }

  for (const row of rows) {
    const key = row.createdAt.toISOString().slice(0, 10);
    const bucket = map.get(key);
    if (!bucket) continue;
    if (row.type === "PROFILE_VIEW") bucket.profileViews += 1;
    if (row.type === "WHATSAPP_CLICK") bucket.whatsappClicks += 1;
  }

  return [...map.entries()].map(([date, counts]) => ({ date, ...counts }));
}

export type VendorActivityRow = {
  id: string;
  businessName: string;
  slug: string;
  profileViews: number;
  whatsappClicks: number;
  allTimeViews: number;
  allTimeWhatsappClicks: number;
};

async function topVendorsByEventType(
  type: "PROFILE_VIEW" | "WHATSAPP_CLICK",
  days: number,
  take: number,
): Promise<VendorActivityRow[]> {
  const since = daysAgo(days);
  const [primary, secondary] = await Promise.all([
    prisma.activityEvent.groupBy({
      by: ["vendorId"],
      where: { type, createdAt: { gte: since } },
      _count: { _all: true },
    }),
    prisma.activityEvent.groupBy({
      by: ["vendorId"],
      where: {
        type: type === "PROFILE_VIEW" ? "WHATSAPP_CLICK" : "PROFILE_VIEW",
        createdAt: { gte: since },
      },
      _count: { _all: true },
    }),
  ]);

  const top = [...primary]
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, take);

  if (top.length === 0) return [];

  const secondaryById = new Map(
    secondary.map((g) => [g.vendorId, g._count._all] as const),
  );

  const vendors = await prisma.vendor.findMany({
    where: { id: { in: top.map((g) => g.vendorId) } },
    select: {
      id: true,
      businessName: true,
      slug: true,
      whatsappClickCount: true,
      viewCount: true,
    },
  });
  const byId = new Map(vendors.map((v) => [v.id, v]));

  return top.map((g) => {
    const vendor = byId.get(g.vendorId);
    const primaryCount = g._count._all;
    const secondaryCount = secondaryById.get(g.vendorId) ?? 0;
    return {
      id: g.vendorId,
      businessName: vendor?.businessName ?? "Unknown",
      slug: vendor?.slug ?? "",
      profileViews: type === "PROFILE_VIEW" ? primaryCount : secondaryCount,
      whatsappClicks: type === "WHATSAPP_CLICK" ? primaryCount : secondaryCount,
      allTimeViews: vendor?.viewCount ?? 0,
      allTimeWhatsappClicks: vendor?.whatsappClickCount ?? 0,
    };
  });
}

/** Top vendors by recent profile views. */
export async function getTopVendorsByActivity(days = 28, take = 10) {
  return topVendorsByEventType("PROFILE_VIEW", days, take);
}

/** Top vendors by recent WhatsApp enquiry clicks. */
export async function getTopVendorsByWhatsappClicks(days = 28, take = 10) {
  return topVendorsByEventType("WHATSAPP_CLICK", days, take);
}
