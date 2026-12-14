/**
 * Demo Google reviewers + vendor ratings (published / flagged).
 */
import { DEMO_PREFIX, type SeedDb } from "./types";

const DEMO_REVIEWERS = [
  {
    email: `${DEMO_PREFIX}adaeze.okonkwo@example.com`,
    name: "Adaeze Okonkwo",
    googleSub: `${DEMO_PREFIX}google-sub-adaeze`,
  },
  {
    email: `${DEMO_PREFIX}tunde.balogun@example.com`,
    name: "Tunde Balogun",
    googleSub: `${DEMO_PREFIX}google-sub-tunde`,
  },
  {
    email: `${DEMO_PREFIX}chioma.eze@example.com`,
    name: "Chioma Eze",
    googleSub: `${DEMO_PREFIX}google-sub-chioma`,
  },
  {
    email: `${DEMO_PREFIX}ibrahim.sule@example.com`,
    name: "Ibrahim Sule",
    googleSub: `${DEMO_PREFIX}google-sub-ibrahim`,
  },
  {
    email: `${DEMO_PREFIX}funke.adebayo@example.com`,
    name: "Funke Adebayo",
    googleSub: `${DEMO_PREFIX}google-sub-funke`,
  },
  {
    email: `${DEMO_PREFIX}chinedu.obi@example.com`,
    name: "Chinedu Obi",
    googleSub: `${DEMO_PREFIX}google-sub-chinedu`,
  },
] as const;

/** Ratings keyed by vendor slug → reviewer email → score/comment/status */
const DEMO_RATINGS: Array<{
  vendorSlug: string;
  reviewerEmail: string;
  score: number;
  comment: string;
  status: "PUBLISHED" | "FLAGGED";
  flagReason?: "UNTRUE" | "MISLEADING" | "SPAM" | "OTHER";
  daysAgo: number;
}> = [
  {
    vendorSlug: `${DEMO_PREFIX}lagos-feast-co`,
    reviewerEmail: `${DEMO_PREFIX}adaeze.okonkwo@example.com`,
    score: 5,
    comment: "Food was outstanding and service was on time for our wedding.",
    status: "PUBLISHED",
    daysAgo: 40,
  },
  {
    vendorSlug: `${DEMO_PREFIX}lagos-feast-co`,
    reviewerEmail: `${DEMO_PREFIX}tunde.balogun@example.com`,
    score: 4,
    comment: "Great buffet. Would love more dessert options next time.",
    status: "PUBLISHED",
    daysAgo: 22,
  },
  {
    vendorSlug: `${DEMO_PREFIX}lagos-feast-co`,
    reviewerEmail: `${DEMO_PREFIX}chioma.eze@example.com`,
    score: 5,
    comment: "Guests are still talking about the jollof.",
    status: "PUBLISHED",
    daysAgo: 8,
  },
  {
    vendorSlug: `${DEMO_PREFIX}golden-bloom-events`,
    reviewerEmail: `${DEMO_PREFIX}funke.adebayo@example.com`,
    score: 5,
    comment: "The floral arch was exactly what we dreamed of.",
    status: "PUBLISHED",
    daysAgo: 30,
  },
  {
    vendorSlug: `${DEMO_PREFIX}golden-bloom-events`,
    reviewerEmail: `${DEMO_PREFIX}ibrahim.sule@example.com`,
    score: 4,
    comment: "Beautiful setup. Delivery ran a little late but worth it.",
    status: "PUBLISHED",
    daysAgo: 12,
  },
  {
    vendorSlug: `${DEMO_PREFIX}pepper-palm-catering`,
    reviewerEmail: `${DEMO_PREFIX}chinedu.obi@example.com`,
    score: 5,
    comment: "Best asun and pepper soup for our birthday hangout.",
    status: "PUBLISHED",
    daysAgo: 18,
  },
  {
    vendorSlug: `${DEMO_PREFIX}pepper-palm-catering`,
    reviewerEmail: `${DEMO_PREFIX}adaeze.okonkwo@example.com`,
    score: 4,
    comment: "Portions were generous and spice level was perfect.",
    status: "PUBLISHED",
    daysAgo: 5,
  },
  {
    vendorSlug: `${DEMO_PREFIX}lens-light-studio`,
    reviewerEmail: `${DEMO_PREFIX}tunde.balogun@example.com`,
    score: 5,
    comment: "Photos came out cinematic. Highly recommend.",
    status: "PUBLISHED",
    daysAgo: 25,
  },
  {
    vendorSlug: `${DEMO_PREFIX}lens-light-studio`,
    reviewerEmail: `${DEMO_PREFIX}funke.adebayo@example.com`,
    score: 5,
    comment: "Same-day reel had everyone emotional. Amazing team.",
    status: "PUBLISHED",
    daysAgo: 9,
  },
  {
    vendorSlug: `${DEMO_PREFIX}lens-light-studio`,
    reviewerEmail: `${DEMO_PREFIX}chioma.eze@example.com`,
    score: 3,
    comment: "Photos are fine but delivery took longer than promised.",
    status: "FLAGGED",
    flagReason: "MISLEADING",
    daysAgo: 3,
  },
  {
    vendorSlug: `${DEMO_PREFIX}beatwave-dj`,
    reviewerEmail: `${DEMO_PREFIX}ibrahim.sule@example.com`,
    score: 4,
    comment: "Kept the dance floor full all night.",
    status: "PUBLISHED",
    daysAgo: 15,
  },
  {
    vendorSlug: `${DEMO_PREFIX}savory-roots-delight`,
    reviewerEmail: `${DEMO_PREFIX}chinedu.obi@example.com`,
    score: 5,
    comment: "Cake design was flawless and tasted even better.",
    status: "PUBLISHED",
    daysAgo: 11,
  },
  {
    vendorSlug: `${DEMO_PREFIX}savory-roots-delight`,
    reviewerEmail: `${DEMO_PREFIX}adaeze.okonkwo@example.com`,
    score: 5,
    comment: "Ordered cupcakes for the office — everyone loved them.",
    status: "PUBLISHED",
    daysAgo: 4,
  },
  {
    vendorSlug: `${DEMO_PREFIX}aura-makeup-house`,
    reviewerEmail: `${DEMO_PREFIX}funke.adebayo@example.com`,
    score: 5,
    comment: "Bridal look lasted through the entire owambe.",
    status: "PUBLISHED",
    daysAgo: 20,
  },
  {
    vendorSlug: `${DEMO_PREFIX}palm-court-venue`,
    reviewerEmail: `${DEMO_PREFIX}tunde.balogun@example.com`,
    score: 4,
    comment: "Hall is spacious and power never went out.",
    status: "PUBLISHED",
    daysAgo: 28,
  },
  {
    vendorSlug: `${DEMO_PREFIX}toast-tonic-bar`,
    reviewerEmail: `${DEMO_PREFIX}chioma.eze@example.com`,
    score: 5,
    comment: "Cocktails were creative and bartenders were professional.",
    status: "PUBLISHED",
    daysAgo: 6,
  },
  {
    vendorSlug: `${DEMO_PREFIX}canopy-kings-rentals`,
    reviewerEmail: `${DEMO_PREFIX}ibrahim.sule@example.com`,
    score: 3,
    comment: "Chairs arrived late but setup looked good eventually.",
    status: "PUBLISHED",
    daysAgo: 14,
  },
];

function daysAgo(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(14, 30, 0, 0);
  return d;
}

export async function seedDemoRatings(prisma: SeedDb) {
  const reviewers = [];
  for (const reviewer of DEMO_REVIEWERS) {
    const row = await prisma.reviewer.upsert({
      where: { email: reviewer.email },
      update: {
        name: reviewer.name,
        googleSub: reviewer.googleSub,
        status: "ACTIVE",
        bannedAt: null,
        banReason: null,
      },
      create: {
        email: reviewer.email,
        name: reviewer.name,
        googleSub: reviewer.googleSub,
        status: "ACTIVE",
      },
      select: { id: true, email: true },
    });
    reviewers.push(row);
  }
  const reviewerByEmail = new Map(reviewers.map((r) => [r.email, r.id]));

  const vendors = await prisma.vendor.findMany({
    where: { slug: { startsWith: DEMO_PREFIX } },
    select: { id: true, slug: true },
  });
  const vendorBySlug = new Map(vendors.map((v) => [v.slug, v.id]));

  const admin = await prisma.adminUser.findFirst({
    where: { role: "SUPER_ADMIN" },
    select: { id: true },
  });

  // Replace demo ratings for demo vendors for a clean re-seed.
  await prisma.rating.deleteMany({
    where: { vendorId: { in: vendors.map((v) => v.id) } },
  });

  let created = 0;
  for (const rating of DEMO_RATINGS) {
    const vendorId = vendorBySlug.get(rating.vendorSlug);
    const reviewerId = reviewerByEmail.get(rating.reviewerEmail);
    if (!vendorId || !reviewerId) continue;

    const createdAt = daysAgo(rating.daysAgo);
    await prisma.rating.create({
      data: {
        vendorId,
        reviewerId,
        score: rating.score,
        comment: rating.comment,
        status: rating.status,
        flagReason: rating.status === "FLAGGED" ? (rating.flagReason ?? "OTHER") : null,
        flaggedAt: rating.status === "FLAGGED" ? createdAt : null,
        flaggedById: rating.status === "FLAGGED" ? (admin?.id ?? null) : null,
        createdAt,
        updatedAt: createdAt,
      },
    });
    created += 1;
  }

  // Recompute denormalized rating fields (PUBLISHED + FLAGGED count toward average).
  for (const vendor of vendors) {
    const agg = await prisma.rating.aggregate({
      where: {
        vendorId: vendor.id,
        status: { in: ["PUBLISHED", "FLAGGED"] },
      },
      _avg: { score: true },
      _count: { _all: true },
    });
    const ratingCount = agg._count._all;
    const ratingAverage = ratingCount
      ? Math.round((agg._avg.score ?? 0) * 10) / 10
      : 0;
    await prisma.vendor.update({
      where: { id: vendor.id },
      data: { ratingAverage, ratingCount },
    });
  }

  console.log(`Seeded ${reviewers.length} reviewers and ${created} ratings`);
}
