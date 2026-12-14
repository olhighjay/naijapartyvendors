/**
 * Demo PROFILE_VIEW and WHATSAPP_CLICK activity for charts + counters.
 */
import { DEMO_PREFIX, type SeedDb } from "./types";

/** Relative activity volume per approved demo vendor slug. */
const ACTIVITY_WEIGHTS: Record<
  string,
  { views: number; clicks: number }
> = {
  [`${DEMO_PREFIX}lagos-feast-co`]: { views: 180, clicks: 64 },
  [`${DEMO_PREFIX}golden-bloom-events`]: { views: 140, clicks: 52 },
  [`${DEMO_PREFIX}pepper-palm-catering`]: { views: 95, clicks: 38 },
  [`${DEMO_PREFIX}lens-light-studio`]: { views: 210, clicks: 71 },
  [`${DEMO_PREFIX}beatwave-dj`]: { views: 88, clicks: 41 },
  [`${DEMO_PREFIX}savory-roots-delight`]: { views: 120, clicks: 55 },
  [`${DEMO_PREFIX}aura-makeup-house`]: { views: 76, clicks: 29 },
  [`${DEMO_PREFIX}canopy-kings-rentals`]: { views: 60, clicks: 22 },
  [`${DEMO_PREFIX}palm-court-venue`]: { views: 150, clicks: 48 },
  [`${DEMO_PREFIX}toast-tonic-bar`]: { views: 70, clicks: 33 },
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Deterministic jitter so re-seeds stay stable. */
function jitterMs(seed: number) {
  return Math.floor(((seed * 9301 + 49297) % 233280) / 233280) * DAY_MS;
}

/**
 * Spread events across ~6 months with ~40% falling in the last 30 days
 * so dashboard KPIs and 30-day top-vendor charts look populated.
 */
function spreadTimestamps(count: number, withinDays: number): Date[] {
  const now = Date.now();
  const stamps: Date[] = [];
  const recentCount = Math.max(1, Math.round(count * 0.4));

  for (let i = 0; i < count; i++) {
    const dayOffset =
      i < recentCount
        ? Math.floor((i / recentCount) * 30)
        : 30 +
          Math.floor(
            ((i - recentCount) / Math.max(count - recentCount, 1)) *
              (withinDays - 30),
          );
    stamps.push(new Date(now - dayOffset * DAY_MS - jitterMs(i + count)));
  }
  return stamps;
}

export async function seedDemoActivity(prisma: SeedDb) {
  const vendors = await prisma.vendor.findMany({
    where: {
      slug: { startsWith: DEMO_PREFIX },
      status: "APPROVED",
    },
    select: { id: true, slug: true },
  });

  const vendorIds = vendors.map((v) => v.id);
  await prisma.activityEvent.deleteMany({
    where: { vendorId: { in: vendorIds } },
  });

  let viewEvents = 0;
  let clickEvents = 0;

  for (const vendor of vendors) {
    const weights = ACTIVITY_WEIGHTS[vendor.slug] ?? { views: 40, clicks: 12 };
    const viewTimes = spreadTimestamps(weights.views, 170);
    const clickTimes = spreadTimestamps(weights.clicks, 170);

    if (viewTimes.length > 0) {
      await prisma.activityEvent.createMany({
        data: viewTimes.map((createdAt) => ({
          vendorId: vendor.id,
          type: "PROFILE_VIEW" as const,
          createdAt,
        })),
      });
      viewEvents += viewTimes.length;
    }

    if (clickTimes.length > 0) {
      await prisma.activityEvent.createMany({
        data: clickTimes.map((createdAt) => ({
          vendorId: vendor.id,
          type: "WHATSAPP_CLICK" as const,
          createdAt,
        })),
      });
      clickEvents += clickTimes.length;
    }

    await prisma.vendor.update({
      where: { id: vendor.id },
      data: {
        viewCount: weights.views,
        whatsappClickCount: weights.clicks,
      },
    });
  }

  console.log(
    `Seeded ${viewEvents} profile views and ${clickEvents} WhatsApp clicks across ${vendors.length} vendors`,
  );
}
