"use server";

import { revalidatePath } from "next/cache";
import { requirePermissionAction } from "@/lib/auth";
import { adminAuditActor, logAudit } from "@/services/audit";
import { getClientIp } from "@/utils/request";
import {
  failure,
  success,
  toFailure,
  validationFailure,
  type ActionResult,
} from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";
import { rateLimit } from "@/utils/rate-limit";
import { flagRatingSchema, ratingSchema } from "@/utils/validation";
import {
  createRating,
  flagRating,
  restoreRating,
  softDeleteRating,
  unflagRating,
} from "@/services/ratings";
import { banReviewer, unbanReviewer } from "@/services/reviewers";
import {
  isGoogleSignInConfigured,
  verifyGoogleIdToken,
} from "@/services/google-id-token";
import { prisma } from "@/services/db";

export type SubmitRatingData = { ratingAverage: number; ratingCount: number };

async function revalidateVendorPaths(vendorId: string) {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { slug: true },
  });
  if (vendor) revalidatePath(`/vendors/${vendor.slug}`);
  revalidatePath("/vendors");
  revalidatePath("/admin/ratings");
  revalidatePath("/admin");
}

/**
 * Public rating: Google Sign-In required.
 * `submitRating(prevState, formData)` with vendorId, score, comment, idToken.
 */
export async function submitRating(
  _prevState: unknown,
  formData: FormData,
): Promise<ActionResult<SubmitRatingData>> {
  try {
    if (!isGoogleSignInConfigured()) {
      return failure("Reviews aren’t available right now. Please try again later.");
    }

    const parsed = ratingSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) return validationFailure(parsed.error);
    const { vendorId, score, comment, idToken } = parsed.data;

    const ip = await getClientIp();
    const limit = rateLimit(`rating:${ip}`, 10, 60 * 60 * 1000);
    if (!limit.ok) {
      return failure(
        "Too many review attempts from your network. Please try again later.",
      );
    }

    const identity = await verifyGoogleIdToken(idToken);
    const { ratingAverage, ratingCount, rating } = await createRating({
      vendorId,
      score,
      comment,
      identity,
    });

    await revalidateVendorPaths(rating.vendorId);
    await logAudit({
      action: AuditActions.RATING_SUBMIT,
      actorType: "REVIEWER",
      actorLabel: identity.email,
      entityType: "Rating",
      entityId: rating.id,
      whatChanged: "Rating score",
      from: null,
      to: String(score),
      metadata: { vendorId },
      ip,
    });
    return success({ ratingAverage, ratingCount });
  } catch (err) {
    return toFailure(err);
  }
}

export async function flagRatingAction(
  input: FormData | { id: string; flagReason: string },
): Promise<ActionResult<SubmitRatingData>> {
  const admin = await requirePermissionAction("ratings.write");
  try {
    const raw =
      input instanceof FormData ? Object.fromEntries(input.entries()) : input;
    const parsed = flagRatingSchema.safeParse(raw);
    if (!parsed.success) return validationFailure(parsed.error);

    const { rating, ratingAverage, ratingCount } = await flagRating(
      parsed.data.id,
      parsed.data.flagReason,
      admin.id,
    );
    await revalidateVendorPaths(rating.vendorId);
    await logAudit({
      action: AuditActions.RATING_FLAG,
      ...adminAuditActor(admin),
      entityType: "Rating",
      entityId: rating.id,
      whatChanged: "Flagged a rating",
      metadata: { flagReason: parsed.data.flagReason, vendorId: rating.vendorId },
    });
    return success({ ratingAverage, ratingCount });
  } catch (err) {
    return toFailure(err);
  }
}

export async function softDeleteRatingAction(
  id: string,
): Promise<ActionResult<SubmitRatingData>> {
  const admin = await requirePermissionAction("ratings.write");
  try {
    const { rating, ratingAverage, ratingCount } = await softDeleteRating(id);
    await revalidateVendorPaths(rating.vendorId);
    await logAudit({
      action: AuditActions.RATING_SOFT_DELETE,
      ...adminAuditActor(admin),
      entityType: "Rating",
      entityId: rating.id,
      whatChanged: "Soft-deleted a rating",
      metadata: { vendorId: rating.vendorId },
    });
    return success({ ratingAverage, ratingCount });
  } catch (err) {
    return toFailure(err);
  }
}

export async function unflagRatingAction(
  id: string,
): Promise<ActionResult<SubmitRatingData>> {
  const admin = await requirePermissionAction("ratings.write");
  try {
    const { rating, ratingAverage, ratingCount } = await unflagRating(id);
    await revalidateVendorPaths(rating.vendorId);
    await logAudit({
      action: AuditActions.RATING_UNFLAG,
      ...adminAuditActor(admin),
      entityType: "Rating",
      entityId: rating.id,
      whatChanged: "Unflagged a rating",
      metadata: { vendorId: rating.vendorId },
    });
    return success({ ratingAverage, ratingCount });
  } catch (err) {
    return toFailure(err);
  }
}

export async function restoreRatingAction(
  id: string,
): Promise<ActionResult<SubmitRatingData>> {
  const admin = await requirePermissionAction("ratings.write");
  try {
    const { rating, ratingAverage, ratingCount } = await restoreRating(id);
    await revalidateVendorPaths(rating.vendorId);
    await logAudit({
      action: AuditActions.RATING_RESTORE,
      ...adminAuditActor(admin),
      entityType: "Rating",
      entityId: rating.id,
      whatChanged: "Restored a rating",
      metadata: { vendorId: rating.vendorId },
    });
    return success({ ratingAverage, ratingCount });
  } catch (err) {
    return toFailure(err);
  }
}

export async function banReviewerAction(
  reviewerId: string,
): Promise<ActionResult> {
  const admin = await requirePermissionAction("ratings.write");
  try {
    await banReviewer(reviewerId);
    revalidatePath("/admin/ratings");
    await logAudit({
      action: AuditActions.REVIEWER_BAN,
      ...adminAuditActor(admin),
      entityType: "Reviewer",
      entityId: reviewerId,
      whatChanged: "Reviewer status",
      from: "ACTIVE",
      to: "BANNED",
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

export async function unbanReviewerAction(
  reviewerId: string,
): Promise<ActionResult> {
  const admin = await requirePermissionAction("ratings.write");
  try {
    await unbanReviewer(reviewerId);
    revalidatePath("/admin/ratings");
    await logAudit({
      action: AuditActions.REVIEWER_UNBAN,
      ...adminAuditActor(admin),
      entityType: "Reviewer",
      entityId: reviewerId,
      whatChanged: "Reviewer status",
      from: "BANNED",
      to: "ACTIVE",
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

/** @deprecated Prefer softDeleteRatingAction */
export async function hideRatingAction(id: string) {
  return softDeleteRatingAction(id);
}

/** @deprecated Prefer restoreRatingAction */
export async function publishRatingAction(id: string) {
  return restoreRatingAction(id);
}
