/**
 * Vendor ratings: create (Google-verified reviewer), list, flag, soft-delete.
 */
import {
  Prisma,
  type RatingFlagReason,
  type RatingStatus,
} from "@/generated/prisma/client";
import { prisma } from "@/services/db";
import { DomainError } from "@/utils/errors";
import { upsertActiveReviewer } from "@/services/reviewers";
import type { GoogleIdentity } from "@/services/google-id-token";

type Tx = Prisma.TransactionClient;

/** Statuses that appear publicly and count toward the vendor average. */
const VISIBLE_STATUSES: RatingStatus[] = ["PUBLISHED", "FLAGGED"];

/** Recompute stored average/count from PUBLISHED + FLAGGED (not DELETED). */
export async function recomputeVendorRating(tx: Tx | typeof prisma, vendorId: string) {
  const agg = await tx.rating.aggregate({
    where: { vendorId, status: { in: VISIBLE_STATUSES } },
    _avg: { score: true },
    _count: { _all: true },
  });
  const ratingCount = agg._count._all;
  const ratingAverage = ratingCount
    ? Math.round((agg._avg.score ?? 0) * 10) / 10
    : 0;
  await tx.vendor.update({
    where: { id: vendorId },
    data: { ratingAverage, ratingCount },
  });
  return { ratingAverage, ratingCount };
}

export async function listPublishedForVendor(
  vendorId: string,
  options: { page?: number; pageSize?: number } = {},
) {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.floor(options.pageSize ?? 10)));
  const where = {
    vendorId,
    status: { in: VISIBLE_STATUSES },
  };

  // Promise.all (not $transaction): avoids adapter-pg concurrent queries on one Client.
  const [total, items] = await Promise.all([
    prisma.rating.count({ where }),
    prisma.rating.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        score: true,
        comment: true,
        status: true,
        flagReason: true,
        createdAt: true,
        reviewer: { select: { name: true } },
      },
    }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Average, count and star split (1-5) of visible ratings. */
export async function getRatingSummary(vendorId: string) {
  const groups = await prisma.rating.groupBy({
    by: ["score"],
    where: { vendorId, status: { in: VISIBLE_STATUSES } },
    _count: { _all: true },
  });
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let sum = 0;
  for (const g of groups) {
    if (g.score >= 1 && g.score <= 5) {
      distribution[g.score as 1 | 2 | 3 | 4 | 5] = g._count._all;
      count += g._count._all;
      sum += g.score * g._count._all;
    }
  }
  return { average: count ? Math.round((sum / count) * 10) / 10 : 0, count, distribution };
}

/** Admin ratings screen: every rating, optionally filtered. */
export async function listRatingsAdmin(
  filters: { status?: RatingStatus; vendorId?: string; page?: number; pageSize?: number } = {},
) {
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(filters.pageSize ?? 10)));
  const where: Prisma.RatingWhereInput = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.vendorId ? { vendorId: filters.vendorId } : {}),
  };
  // Promise.all (not $transaction): avoids adapter-pg concurrent queries on one Client.
  const [total, items] = await Promise.all([
    prisma.rating.count({ where }),
    prisma.rating.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        vendor: { select: { id: true, businessName: true, slug: true } },
        reviewer: {
          select: { id: true, name: true, email: true, status: true },
        },
      },
    }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export type CreateRatingInput = {
  vendorId: string;
  score: number;
  comment?: string | null;
  identity: GoogleIdentity;
};

/** Published immediately; upserts Reviewer from Google identity. */
export async function createRating(input: CreateRatingInput) {
  if (!Number.isInteger(input.score) || input.score < 1 || input.score > 5) {
    throw new DomainError("Choose a rating from 1 to 5 stars.", "score");
  }
  const comment = input.comment?.trim() || null;
  if (comment && comment.length > 600) {
    throw new DomainError("Comment can be at most 600 characters.", "comment");
  }

  const reviewer = await upsertActiveReviewer(input.identity);

  return prisma.$transaction(async (tx) => {
    const vendor = await tx.vendor.findFirst({
      where: { id: input.vendorId, status: "APPROVED" },
      select: { id: true },
    });
    if (!vendor) {
      throw new DomainError("This vendor can’t be reviewed right now.");
    }

    const existing = await tx.rating.findUnique({
      where: {
        vendorId_reviewerId: {
          vendorId: vendor.id,
          reviewerId: reviewer.id,
        },
      },
      select: { id: true },
    });
    if (existing) {
      throw new DomainError(
        "You’ve already reviewed this vendor. Each Google account can leave one review per vendor.",
      );
    }

    const rating = await tx.rating.create({
      data: {
        vendorId: vendor.id,
        reviewerId: reviewer.id,
        score: input.score,
        comment,
        status: "PUBLISHED",
      },
    });
    const totals = await recomputeVendorRating(tx, vendor.id);
    return { rating, reviewer, ...totals };
  });
}

export async function flagRating(
  id: string,
  flagReason: RatingFlagReason,
  adminId: string,
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.rating.findUnique({ where: { id } });
    if (!existing) throw new DomainError("Rating not found.");
    if (existing.status === "DELETED") {
      throw new DomainError("This review was deleted and can’t be flagged.");
    }

    const rating = await tx.rating.update({
      where: { id },
      data: {
        status: "FLAGGED",
        flagReason,
        flaggedAt: new Date(),
        flaggedById: adminId,
        deletedAt: null,
      },
    });
    const totals = await recomputeVendorRating(tx, existing.vendorId);
    return { rating, ...totals };
  });
}

export async function softDeleteRating(id: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.rating.findUnique({ where: { id } });
    if (!existing) throw new DomainError("Rating not found.");

    const rating = await tx.rating.update({
      where: { id },
      data: {
        status: "DELETED",
        deletedAt: new Date(),
        flagReason: null,
        flaggedAt: null,
        flaggedById: null,
      },
    });
    const totals = await recomputeVendorRating(tx, existing.vendorId);
    return { rating, ...totals };
  });
}

export async function unflagRating(id: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.rating.findUnique({ where: { id } });
    if (!existing) throw new DomainError("Rating not found.");
    if (existing.status === "DELETED") {
      throw new DomainError("Restore this review before unflagging.");
    }

    const rating = await tx.rating.update({
      where: { id },
      data: {
        status: "PUBLISHED",
        flagReason: null,
        flaggedAt: null,
        flaggedById: null,
      },
    });
    const totals = await recomputeVendorRating(tx, existing.vendorId);
    return { rating, ...totals };
  });
}

export async function restoreRating(id: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.rating.findUnique({ where: { id } });
    if (!existing) throw new DomainError("Rating not found.");

    const rating = await tx.rating.update({
      where: { id },
      data: {
        status: "PUBLISHED",
        deletedAt: null,
        flagReason: null,
        flaggedAt: null,
        flaggedById: null,
      },
    });
    const totals = await recomputeVendorRating(tx, existing.vendorId);
    return { rating, ...totals };
  });
}

export type TopRatedVendor = {
  id: string;
  businessName: string;
  slug: string;
  ratingCount: number;
  ratingAverage: number;
};

/** Vendors with the most ratings (by count). */
export async function getTopVendorsByRatingCount(take = 3): Promise<TopRatedVendor[]> {
  return prisma.vendor.findMany({
    where: { ratingCount: { gt: 0 } },
    orderBy: [{ ratingCount: "desc" }, { ratingAverage: "desc" }],
    take,
    select: {
      id: true,
      businessName: true,
      slug: true,
      ratingCount: true,
      ratingAverage: true,
    },
  });
}

/** Vendors with the highest average rating (ties broken by count). */
export async function getTopVendorsByRatingAverage(take = 3): Promise<TopRatedVendor[]> {
  return prisma.vendor.findMany({
    where: { ratingCount: { gt: 0 } },
    orderBy: [{ ratingAverage: "desc" }, { ratingCount: "desc" }],
    take,
    select: {
      id: true,
      businessName: true,
      slug: true,
      ratingCount: true,
      ratingAverage: true,
    },
  });
}

/** @deprecated Use softDeleteRating */
export const hideRating = softDeleteRating;
/** @deprecated Use unflagRating / restoreRating */
export const publishRating = restoreRating;
