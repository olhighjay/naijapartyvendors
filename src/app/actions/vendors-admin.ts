"use server";

import { revalidatePath } from "next/cache";
import { requirePermissionAction } from "@/lib/auth";
import { adminAuditActor, logAudit } from "@/services/audit";
import {
  failure,
  success,
  toFailure,
  toRawObject,
  validationFailure,
  type ActionResult,
} from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";
import type {
  VendorBulkActionKind,
  VendorBulkActionResult,
} from "@/types/vendor-bulk-action";
import { DomainError } from "@/utils/errors";
import { adminVendorSchema, rejectSchema } from "@/utils/validation";
import {
  addVendorImages,
  addVendorVideos,
  approveVendor,
  createVendor,
  deleteVendor,
  getVendorById,
  reopenVendor,
  reorderVendorImages,
  rejectVendor,
  removeVendorImage,
  removeVendorVideo,
  replaceVendorImagePath,
  restoreVendor,
  setVendorLogo,
  suspendVendor,
  updateVendor,
  type AdminVendor,
  type VendorInput,
} from "@/services/vendors";
import {
  deleteStoredFile,
  deleteVendorUploads,
  filesFromFormData,
  prepareImages,
  prepareVideos,
  saveImages,
  saveVideos,
} from "@/services/uploads";
import { adminResendPendingVerification } from "@/services/verification";
import type { AuthAdmin } from "@/types/auth";

function refresh(slug?: string, id?: string) {
  revalidatePath("/");
  revalidatePath("/vendors");
  revalidatePath("/categories/[slug]", "page");
  if (slug) revalidatePath(`/vendors/${slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/vendors");
  if (id) revalidatePath(`/admin/vendors/${id}`);
}

type VendorResult = ActionResult<{ id: string; slug: string; status: string }>;

const summary = (v: AdminVendor) => ({ id: v.id, slug: v.slug, status: v.status });

/** Map the parsed admin form to VendorInput, with explicit nulls for cleared fields. */
function toInput(
  d: ReturnType<typeof adminVendorSchema.parse>,
  formData?: FormData,
): VendorInput {
  const latRaw = formData?.get("latitude");
  const lngRaw = formData?.get("longitude");
  const latitude =
    typeof latRaw === "string" && latRaw.trim() ? Number(latRaw) : null;
  const longitude =
    typeof lngRaw === "string" && lngRaw.trim() ? Number(lngRaw) : null;
  return {
    businessName: d.businessName,
    description: d.description,
    categoryId: d.categoryId,
    state: d.state,
    lga: d.lga,
    city: d.city ?? "",
    whatsappNumber: d.whatsappNumber,
    slug: d.slug,
    email: d.email ?? null,
    address: d.address,
    latitude: Number.isFinite(latitude) ? latitude : null,
    longitude: Number.isFinite(longitude) ? longitude : null,
    priceNote: d.priceNote ?? null,
    minPrice: d.minPrice ?? null,
    maxPrice: d.maxPrice ?? null,
    services: d.services,
    instagram: d.instagram ?? null,
    website: d.website ?? null,
  };
}

/** Save optional `photos` files for a vendor; returns messages for failures. */
async function savePhotos(vendorId: string, businessName: string, formData: FormData) {
  const files = filesFromFormData(formData, "photos");
  if (files.length === 0) return [];
  const existing = (await getVendorById(vendorId))?.images.length ?? 0;
  const prepared = await prepareImages(files, existing);
  const errors = [...prepared.errors];
  const { saved, errors: writeErrors } = await saveImages(vendorId, prepared.images);
  errors.push(...writeErrors);
  if (saved.length > 0) {
    await addVendorImages(
      vendorId,
      saved.map((storagePath) => ({ storagePath, altText: businessName })),
    );
  }
  return errors;
}

/** Apply deferred removals from `removeImageIds` (comma-separated). */
async function applyDeferredImageRemovals(vendorId: string, formData: FormData) {
  const raw = String(formData.get("removeImageIds") ?? "");
  const ids = [
    ...new Set(
      raw
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ];
  for (const imageId of ids) {
    try {
      const removed = await removeVendorImage(imageId);
      if (removed.vendorId !== vendorId) continue;
      await deleteStoredFile(removed.storagePath);
    } catch {
      // Skip stale ids (already removed / wrong vendor).
    }
  }
}

/**
 * Apply deferred per-image replacements from `replacePhoto_<imageId>` file fields.
 */
async function applyDeferredImageReplacements(vendorId: string, formData: FormData) {
  const errors: string[] = [];
  for (const key of formData.keys()) {
    if (!key.startsWith("replacePhoto_")) continue;
    const imageId = key.slice("replacePhoto_".length);
    if (!imageId) continue;
    const files = filesFromFormData(formData, key).slice(0, 1);
    if (files.length === 0) continue;

    const vendor = await getVendorById(vendorId);
    const existing = vendor?.images.find((image) => image.id === imageId);
    if (!existing) {
      errors.push("One of the images to replace is no longer available.");
      continue;
    }

    const prepared = await prepareImages(files, 0);
    if (prepared.errors.length > 0 || prepared.images.length === 0) {
      errors.push(...prepared.errors);
      continue;
    }
    const { saved, errors: writeErrors } = await saveImages(vendorId, prepared.images);
    errors.push(...writeErrors);
    if (!saved[0]) continue;

    await replaceVendorImagePath(imageId, saved[0]);
    if (existing.storagePath !== saved[0]) {
      await deleteStoredFile(existing.storagePath);
    }
  }
  return errors;
}

/** Replace business logo when a `logo` file is present. */
async function saveLogo(vendorId: string, formData: FormData) {
  const logoFiles = filesFromFormData(formData, "logo").slice(0, 1);
  if (logoFiles.length === 0) return [];
  const prepared = await prepareImages(logoFiles);
  if (prepared.errors.length) return prepared.errors;
  const { saved, errors } = await saveImages(vendorId, prepared.images);
  if (saved[0]) {
    const existing = await getVendorById(vendorId);
    if (existing?.logoPath) await deleteStoredFile(existing.logoPath);
    await setVendorLogo(vendorId, saved[0]);
  }
  return errors;
}

/** Apply deferred removals from `removeVideoIds` (comma-separated). */
async function applyDeferredVideoRemovals(vendorId: string, formData: FormData) {
  const raw = String(formData.get("removeVideoIds") ?? "");
  const ids = [
    ...new Set(
      raw
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ];
  const removedIds: string[] = [];
  for (const videoId of ids) {
    try {
      const removed = await removeVendorVideo(videoId);
      if (removed.vendorId !== vendorId) continue;
      await deleteStoredFile(removed.storagePath);
      removedIds.push(removed.id);
    } catch {
      // Skip stale ids (already removed / wrong vendor).
    }
  }
  return removedIds;
}

/** Save optional short `videos` (max 2 × 10s) for a vendor. */
async function saveVendorVideos(vendorId: string, formData: FormData) {
  const files = filesFromFormData(formData, "videos");
  if (files.length === 0) return { errors: [] as string[], savedCount: 0 };
  const durationHints = String(formData.get("videoDurations") ?? "")
    .split(",")
    .map((part) => Number(part.trim()))
    .filter((n) => Number.isFinite(n));
  const existing = (await getVendorById(vendorId))?.videos.length ?? 0;
  const prepared = await prepareVideos(files, existing, durationHints);
  const errors = [...prepared.errors];
  const { saved, errors: writeErrors } = await saveVideos(vendorId, prepared.videos);
  errors.push(...writeErrors);
  if (saved.length > 0) {
    await addVendorVideos(vendorId, saved);
  }
  return { errors, savedCount: saved.length };
}

/** Create a vendor. FormData = admin form fields (+ `approveNow`, `photos`). */
export async function createVendorAction(
  formData: FormData,
): Promise<ActionResult<{ id: string; slug: string; status: string; photoErrors?: string[] }>> {
  const admin = await requirePermissionAction("vendors.write");
  try {
    const parsed = adminVendorSchema.safeParse(toRawObject(formData));
    if (!parsed.success) return validationFailure(parsed.error);

    // Reject invalid videos before creating the listing (save still runs after create).
    const videoFiles = filesFromFormData(formData, "videos");
    if (videoFiles.length > 0) {
      const durationHints = String(formData.get("videoDurations") ?? "")
        .split(",")
        .map((part) => Number(part.trim()))
        .filter((n) => Number.isFinite(n));
      const check = await prepareVideos(videoFiles, 0, durationHints);
      if (check.errors.length > 0) {
        return failure(check.errors.join(" "), { videos: check.errors.join(" ") });
      }
    }

    const vendor = await createVendor(toInput(parsed.data, formData), {
      source: "admin",
      adminId: admin.id,
      approve: parsed.data.approveNow === true,
    });
    const videoResult = await saveVendorVideos(vendor.id, formData).catch(() => ({
      errors: ["Videos could not be saved."],
      savedCount: 0,
    }));
    const photoErrors = [
      ...(await savePhotos(vendor.id, vendor.businessName, formData).catch(() => [
        "Service images could not be saved.",
      ])),
      ...(await saveLogo(vendor.id, formData).catch(() => ["Logo could not be saved."])),
      ...videoResult.errors,
    ];
    refresh(vendor.slug, vendor.id);
    await logAudit({
      action: AuditActions.VENDOR_CREATE,
      ...adminAuditActor(admin),
      entityType: "Vendor",
      entityId: vendor.id,
      whatChanged: `Created vendor ${vendor.businessName}`,
      metadata: {
        slug: vendor.slug,
        status: vendor.status,
        approveNow: parsed.data.approveNow === true,
        videosSaved: videoResult.savedCount,
      },
    });
    if (videoResult.savedCount > 0) {
      await logAudit({
        action: AuditActions.VENDOR_VIDEOS_ADD,
        ...adminAuditActor(admin),
        entityType: "Vendor",
        entityId: vendor.id,
        whatChanged: "Vendor videos added",
        to: String(videoResult.savedCount),
        metadata: { slug: vendor.slug },
      });
    }
    return success({ ...summary(vendor), photoErrors: photoErrors.length ? photoErrors : undefined });
  } catch (err) {
    return toFailure(err);
  }
}

/** Edit every field in SDD 7.2. Clearing an optional field clears it on the record. */
export async function updateVendorAction(id: string, formData: FormData): Promise<VendorResult> {
  const admin = await requirePermissionAction("vendors.write");
  try {
    const parsed = adminVendorSchema.safeParse(toRawObject(formData));
    if (!parsed.success) return validationFailure(parsed.error);

    const input = toInput(parsed.data, formData);
    const vendor = await updateVendor(id, input);
    await applyDeferredImageRemovals(vendor.id, formData);
    await applyDeferredImageReplacements(vendor.id, formData).catch(() => []);
    const removedVideoIds = await applyDeferredVideoRemovals(vendor.id, formData);
    await savePhotos(vendor.id, vendor.businessName, formData).catch(() => []);
    await saveLogo(vendor.id, formData).catch(() => []);
    const videoResult = await saveVendorVideos(vendor.id, formData).catch(() => ({
      errors: ["Videos could not be saved."],
      savedCount: 0,
    }));
    if (videoResult.errors.length > 0) {
      return failure(videoResult.errors.join(" "), { videos: videoResult.errors.join(" ") });
    }
    refresh(vendor.slug, vendor.id);
    await logAudit({
      action: AuditActions.VENDOR_UPDATE,
      ...adminAuditActor(admin),
      entityType: "Vendor",
      entityId: vendor.id,
      whatChanged: `Updated vendor ${vendor.businessName}`,
      metadata: {
        slug: vendor.slug,
        videosAdded: videoResult.savedCount,
        videosRemoved: removedVideoIds.length,
      },
    });
    if (videoResult.savedCount > 0) {
      await logAudit({
        action: AuditActions.VENDOR_VIDEOS_ADD,
        ...adminAuditActor(admin),
        entityType: "Vendor",
        entityId: vendor.id,
        whatChanged: "Vendor videos added",
        to: String(videoResult.savedCount),
        metadata: { slug: vendor.slug },
      });
    }
    for (const videoId of removedVideoIds) {
      await logAudit({
        action: AuditActions.VENDOR_VIDEO_REMOVE,
        ...adminAuditActor(admin),
        entityType: "VendorVideo",
        entityId: videoId,
        whatChanged: "Vendor video removed",
        metadata: { vendorId: vendor.id, slug: vendor.slug },
      });
    }
    return success(summary(vendor));
  } catch (err) {
    return toFailure(err);
  }
}

async function changeStatus(
  id: string,
  fn: (adminId: string) => Promise<AdminVendor>,
  admin: AuthAdmin,
  action: string,
  metadata?: Record<string, unknown>,
): Promise<VendorResult> {
  try {
    const before = await getVendorById(id);
    const vendor = await fn(admin.id);
    refresh(vendor.slug, id);
    await logAudit({
      action,
      ...adminAuditActor(admin),
      entityType: "Vendor",
      entityId: vendor.id,
      whatChanged: "Vendor status",
      from: before?.status ?? null,
      to: vendor.status,
      metadata: { slug: vendor.slug, ...metadata },
    });
    return success(summary(vendor));
  } catch (err) {
    return toFailure(err);
  }
}

export async function approveVendorAction(id: string): Promise<VendorResult> {
  const admin = await requirePermissionAction("vendors.write");
  return changeStatus(id, (a) => approveVendor(id, a), admin, AuditActions.VENDOR_APPROVE);
}

export async function rejectVendorAction(
  id: string,
  reason?: string | null,
): Promise<VendorResult> {
  const admin = await requirePermissionAction("vendors.write");
  const parsed = rejectSchema.safeParse({ reason: reason ?? "" });
  if (!parsed.success) {
    return validationFailure(parsed.error, "Please check the rejection reason.");
  }
  return changeStatus(
    id,
    (a) => rejectVendor(id, parsed.data.reason ?? null, a),
    admin,
    AuditActions.VENDOR_REJECT,
    { reason: parsed.data.reason ?? null },
  );
}

/** Rejected -> Pending ("send back for another look"). */
export async function reopenVendorAction(id: string): Promise<VendorResult> {
  const admin = await requirePermissionAction("vendors.write");
  return changeStatus(id, (a) => reopenVendor(id, a), admin, AuditActions.VENDOR_REOPEN);
}

export async function suspendVendorAction(id: string): Promise<VendorResult> {
  const admin = await requirePermissionAction("vendors.write");
  return changeStatus(id, (a) => suspendVendor(id, a), admin, AuditActions.VENDOR_SUSPEND);
}

export async function restoreVendorAction(id: string): Promise<VendorResult> {
  const admin = await requirePermissionAction("vendors.write");
  return changeStatus(id, (a) => restoreVendor(id, a), admin, AuditActions.VENDOR_RESTORE);
}

/**
 * Permanently delete. Pass `confirmName` (what the admin typed) to have the
 * server check it matches the business name (SDD 7.5).
 */
export async function deleteVendorAction(
  id: string,
  confirmName?: string,
): Promise<ActionResult> {
  const admin = await requirePermissionAction("vendors.write");
  try {
    const vendor = await getVendorById(id);
    if (!vendor) return failure("Vendor not found.");
    if (confirmName !== undefined && confirmName.trim() !== vendor.businessName) {
      return failure("The name you typed does not match this business.", {
        confirmName: "Type the business name exactly.",
      });
    }
    await deleteVendor(id);
    await deleteVendorUploads(id);
    refresh(vendor.slug);
    await logAudit({
      action: AuditActions.VENDOR_DELETE,
      ...adminAuditActor(admin),
      entityType: "Vendor",
      entityId: id,
      whatChanged: "Vendor deleted",
      from: vendor.status,
      to: null,
      metadata: { slug: vendor.slug, businessName: vendor.businessName },
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

/** Resend email verification when still outstanding. */
export async function adminResendVerificationAction(
  id: string,
): Promise<ActionResult<{ channel: "EMAIL"; businessName: string }>> {
  const admin = await requirePermissionAction("vendors.write");
  try {
    const result = await adminResendPendingVerification(id);
    refresh(undefined, id);
    await logAudit({
      action: AuditActions.VENDOR_RESEND_VERIFICATION,
      ...adminAuditActor(admin),
      entityType: "Vendor",
      entityId: id,
      whatChanged: `Resent ${result.channel} verification for ${result.businessName}`,
      metadata: { channel: result.channel },
    });
    return success(result);
  } catch (err) {
    return toFailure(err);
  }
}

/**
 * Run the same moderation step across many selected vendors.
 * Ineligible rows (wrong status / unfinished verification) count as skipped.
 */
export async function bulkVendorModerationAction(
  ids: string[],
  action: VendorBulkActionKind,
  reason?: string | null,
): Promise<ActionResult<VendorBulkActionResult>> {
  const admin = await requirePermissionAction("vendors.write");
  const uniqueIds = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  if (uniqueIds.length === 0) {
    return failure("Select at least one vendor.");
  }

  let parsedReason: string | null = null;
  if (action === "reject") {
    const parsed = rejectSchema.safeParse({ reason: reason ?? "" });
    if (!parsed.success) {
      return validationFailure(parsed.error, "Please check the rejection reason.");
    }
    parsedReason = parsed.data.reason ?? null;
  }

  let succeeded = 0;
  let skipped = 0;
  let failed = 0;

  for (const id of uniqueIds) {
    try {
      switch (action) {
        case "approve":
          await approveVendor(id, admin.id);
          break;
        case "reject":
          await rejectVendor(id, parsedReason, admin.id);
          break;
        case "suspend":
          await suspendVendor(id, admin.id);
          break;
        case "restore":
          await restoreVendor(id, admin.id);
          break;
        case "reopen":
          await reopenVendor(id, admin.id);
          break;
        case "resend_verification":
          await adminResendPendingVerification(id);
          break;
        default:
          skipped += 1;
          continue;
      }
      succeeded += 1;
    } catch (error) {
      // DomainError usually means “not eligible in current status”
      if (error instanceof DomainError) skipped += 1;
      else failed += 1;
    }
  }

  refresh();
  await logAudit({
    action: AuditActions.VENDOR_BULK,
    ...adminAuditActor(admin),
    entityType: "Vendor",
    whatChanged: `Bulk ${action}: ${succeeded} succeeded, ${skipped} skipped, ${failed} failed`,
    metadata: { action, succeeded, skipped, failed, count: uniqueIds.length },
  });
  return success({ succeeded, skipped, failed });
}

/* Photos ------------------------------------------------------------------- */

/** FormData: multiple `photos` files. Total per vendor capped at MAX_VENDOR_IMAGES. */
export async function addVendorPhotosAction(
  vendorId: string,
  formData: FormData,
): Promise<ActionResult<{ added: number }>> {
  const admin = await requirePermissionAction("vendors.write");
  try {
    const vendor = await getVendorById(vendorId);
    if (!vendor) return failure("Vendor not found.");
    const files = filesFromFormData(formData, "photos");
    if (files.length === 0) return failure("Choose at least one photo.", { photos: "Choose at least one photo." });

    const prepared = await prepareImages(files, vendor.images.length);
    if (prepared.errors.length > 0 && prepared.images.length === 0) {
      const msg = prepared.errors.join(" ");
      return failure(msg, { photos: msg });
    }
    const { saved, errors } = await saveImages(vendorId, prepared.images);
    if (saved.length > 0) {
      await addVendorImages(
        vendorId,
        saved.map((storagePath) => ({ storagePath, altText: vendor.businessName })),
      );
    }
    refresh(vendor.slug, vendorId);
    if (saved.length > 0) {
      await logAudit({
        action: AuditActions.VENDOR_PHOTOS_ADD,
        ...adminAuditActor(admin),
        entityType: "Vendor",
        entityId: vendorId,
        whatChanged: `Added ${saved.length} photo(s) to ${vendor.businessName}`,
        metadata: { added: saved.length },
      });
    }

    const problems = [...prepared.errors, ...errors];
    if (problems.length > 0) {
      const msg = problems.join(" ");
      return { ok: saved.length > 0, error: msg, fieldErrors: { photos: msg }, data: { added: saved.length } };
    }
    return success({ added: saved.length });
  } catch (err) {
    return toFailure(err);
  }
}

export async function removeVendorPhotoAction(imageId: string): Promise<ActionResult> {
  const admin = await requirePermissionAction("vendors.write");
  try {
    const image = await removeVendorImage(imageId);
    await deleteStoredFile(image.storagePath);
    const vendor = await getVendorById(image.vendorId);
    refresh(vendor?.slug, image.vendorId);
    await logAudit({
      action: AuditActions.VENDOR_PHOTO_REMOVE,
      ...adminAuditActor(admin),
      entityType: "Vendor",
      entityId: image.vendorId,
      whatChanged: `Removed a photo from ${vendor?.businessName ?? image.vendorId}`,
      metadata: { imageId },
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

/** First id in the list becomes the card photo. */
export async function reorderVendorPhotosAction(
  vendorId: string,
  orderedImageIds: string[],
): Promise<ActionResult> {
  const admin = await requirePermissionAction("vendors.write");
  try {
    await reorderVendorImages(vendorId, orderedImageIds);
    const vendor = await getVendorById(vendorId);
    refresh(vendor?.slug, vendorId);
    await logAudit({
      action: AuditActions.VENDOR_PHOTOS_REORDER,
      ...adminAuditActor(admin),
      entityType: "Vendor",
      entityId: vendorId,
      whatChanged: `Reordered photos for ${vendor?.businessName ?? vendorId}`,
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}
