"use server";

import { revalidatePath } from "next/cache";
import {
  banReviewerAction,
  flagRatingAction,
  restoreRatingAction,
  softDeleteRatingAction,
  unbanReviewerAction,
  unflagRatingAction,
} from "@/app/actions/ratings";

function refresh() {
  revalidatePath("/admin/ratings");
  revalidatePath("/vendors");
}

export async function adminFlagRatingFormAction(formData: FormData) {
  const result = await flagRatingAction(formData);
  if (!result.ok) throw new Error(result.error ?? "Could not flag review.");
  refresh();
}

export async function adminSoftDeleteRatingFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const result = await softDeleteRatingAction(id);
  if (!result.ok) throw new Error(result.error ?? "Could not delete review.");
  refresh();
}

export async function adminUnflagRatingFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const result = await unflagRatingAction(id);
  if (!result.ok) throw new Error(result.error ?? "Could not unflag review.");
  refresh();
}

export async function adminRestoreRatingFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const result = await restoreRatingAction(id);
  if (!result.ok) throw new Error(result.error ?? "Could not restore review.");
  refresh();
}

export async function adminBanReviewerFormAction(formData: FormData) {
  const reviewerId = String(formData.get("reviewerId") ?? "");
  const result = await banReviewerAction(reviewerId);
  if (!result.ok) throw new Error(result.error ?? "Could not ban reviewer.");
  refresh();
}

export async function adminUnbanReviewerFormAction(formData: FormData) {
  const reviewerId = String(formData.get("reviewerId") ?? "");
  const result = await unbanReviewerAction(reviewerId);
  if (!result.ok) throw new Error(result.error ?? "Could not unban reviewer.");
  refresh();
}

/** @deprecated */
export async function adminHideRatingAction(formData: FormData) {
  return adminSoftDeleteRatingFormAction(formData);
}

/** @deprecated */
export async function adminPublishRatingAction(formData: FormData) {
  return adminRestoreRatingFormAction(formData);
}
