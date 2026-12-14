/**
 * Reviewer accounts (Google-authenticated public reviewers).
 */
import { prisma } from "@/services/db";
import { DomainError } from "@/utils/errors";
import type { GoogleIdentity } from "@/services/google-id-token";

/**
 * Find or create a reviewer from a verified Google identity.
 * Throws if the reviewer is banned.
 */
export async function upsertActiveReviewer(identity: GoogleIdentity) {
  const existing = await prisma.reviewer.findUnique({
    where: { email: identity.email },
  });

  if (existing) {
    if (existing.status === "BANNED") {
      throw new DomainError(
        "Your account can’t leave reviews on this site. Contact support if you think this is a mistake.",
      );
    }

    if (
      existing.name !== identity.name ||
      existing.googleSub !== identity.googleSub
    ) {
      return prisma.reviewer.update({
        where: { id: existing.id },
        data: {
          name: identity.name,
          googleSub: identity.googleSub,
        },
      });
    }
    return existing;
  }

  // Prefer googleSub uniqueness if email is new but sub somehow collides
  const bySub = await prisma.reviewer.findUnique({
    where: { googleSub: identity.googleSub },
  });
  if (bySub) {
    if (bySub.status === "BANNED") {
      throw new DomainError(
        "Your account can’t leave reviews on this site. Contact support if you think this is a mistake.",
      );
    }
    return prisma.reviewer.update({
      where: { id: bySub.id },
      data: { email: identity.email, name: identity.name },
    });
  }

  return prisma.reviewer.create({
    data: {
      email: identity.email,
      name: identity.name,
      googleSub: identity.googleSub,
      status: "ACTIVE",
    },
  });
}

export async function banReviewer(
  reviewerId: string,
  opts: { banReason?: string | null } = {},
) {
  const reviewer = await prisma.reviewer.findUnique({ where: { id: reviewerId } });
  if (!reviewer) throw new DomainError("Reviewer not found.");
  if (reviewer.status === "BANNED") return reviewer;

  return prisma.reviewer.update({
    where: { id: reviewerId },
    data: {
      status: "BANNED",
      bannedAt: new Date(),
      banReason: opts.banReason?.trim() || null,
    },
  });
}

export async function unbanReviewer(reviewerId: string) {
  const reviewer = await prisma.reviewer.findUnique({ where: { id: reviewerId } });
  if (!reviewer) throw new DomainError("Reviewer not found.");

  return prisma.reviewer.update({
    where: { id: reviewerId },
    data: {
      status: "ACTIVE",
      bannedAt: null,
      banReason: null,
    },
  });
}
