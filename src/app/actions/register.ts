"use server";

import { revalidatePath } from "next/cache";
import { logAudit } from "@/services/audit";
import { logger } from "@/services/logger";
import { getClientIp } from "@/utils/request";
import {
  failure,
  success,
  toFailure,
  zodFieldErrors,
  type ActionResult,
} from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";
import { rateLimit } from "@/utils/rate-limit";
import { registrationSchema } from "@/utils/validation";
import {
  addVendorImages,
  addVendorVideos,
  createVendor,
  setVendorLogo,
} from "@/services/vendors";
import {
  filesFromFormData,
  prepareImages,
  prepareVideos,
  saveImages,
  saveVideos,
} from "@/services/uploads";
import { issueRegistrationVerifications } from "@/services/verification";

const FIELDS = [
  "contactName",
  "businessName",
  "description",
  "categoryId",
  "state",
  "lga",
  "city",
  "address",
  "whatsappNumber",
  "email",
  "minPrice",
  "maxPrice",
] as const;

export type RegisterData = {
  vendorId?: string;
  photosSaved?: number;
  logoSaved?: boolean;
  emailVerifySent?: boolean;
  /** Set when the listing was received but some photos could not be saved. */
  photoErrors?: string[];
  verifyErrors?: string[];
  /** Echoed back on failure so the form keeps what the visitor typed. */
  values?: Record<string, string>;
};

/**
 * Public vendor registration (SDD 7.1). Usable with `useActionState`:
 * `registerVendor(prevState, formData)`. Creates a PENDING record.
 * Photos are validated up front; if they are invalid nothing is created and
 * the typed values are returned so the form is not lost.
 */
export async function registerVendor(
  _prevState: unknown,
  formData: FormData,
): Promise<ActionResult<RegisterData>> {
  const values: Record<string, string> = {};
  for (const key of FIELDS) {
    const v = formData.get(key);
    values[key] = typeof v === "string" ? v : "";
  }

  try {
    const ip = await getClientIp();
    const limit = rateLimit(`register:${ip}`, 5, 60 * 60 * 1000);
    if (!limit.ok) {
      return { ...failure("Too many submissions. Please try again later."), data: { values } };
    }

    const raw = { ...Object.fromEntries(formData.entries()) };
    const parsed = registrationSchema.safeParse(raw);
    const files = filesFromFormData(formData, "photos");
    const logoFiles = filesFromFormData(formData, "logo").slice(0, 1);

    const videoFiles = filesFromFormData(formData, "videos");
    const videoDurationHints = String(formData.get("videoDurations") ?? "")
      .split(",")
      .map((part) => Number(part.trim()))
      .filter((n) => Number.isFinite(n));

    const fieldErrors: Record<string, string> = parsed.success
      ? {}
      : zodFieldErrors(parsed.error);

    if (logoFiles.length === 0) {
      fieldErrors.logo = "Business logo is required.";
    }
    if (files.length === 0) {
      fieldErrors.photos = "Upload at least one service image.";
    }

    const prepared =
      files.length > 0 ? await prepareImages(files) : { images: [], errors: [] as string[] };
    const logoPrepared =
      logoFiles.length > 0
        ? await prepareImages(logoFiles)
        : { images: [], errors: [] as string[] };
    const videosPrepared =
      videoFiles.length > 0
        ? await prepareVideos(videoFiles, 0, videoDurationHints)
        : { videos: [], errors: [] as string[] };

    if (prepared.errors.length > 0) fieldErrors.photos = prepared.errors.join(" ");
    if (logoPrepared.errors.length > 0) fieldErrors.logo = logoPrepared.errors.join(" ");
    if (videosPrepared.errors.length > 0) fieldErrors.videos = videosPrepared.errors.join(" ");
    if (!parsed.success || Object.keys(fieldErrors).length > 0) {
      return { ...failure("Please fix the highlighted fields.", fieldErrors), data: { values } };
    }

    const d = parsed.data;
    const latRaw = String(formData.get("latitude") ?? "").trim();
    const lngRaw = String(formData.get("longitude") ?? "").trim();
    const latitude = latRaw ? Number(latRaw) : null;
    const longitude = lngRaw ? Number(lngRaw) : null;
    const vendor = await createVendor(
      {
        businessName: d.businessName,
        description: d.description,
        categoryId: d.categoryId,
        state: d.state,
        lga: d.lga,
        city: d.city ?? "",
        address: d.address,
        latitude: Number.isFinite(latitude) ? latitude : null,
        longitude: Number.isFinite(longitude) ? longitude : null,
        whatsappNumber: d.whatsappNumber,
        email: d.email ?? null,
        minPrice: d.minPrice,
        maxPrice: d.maxPrice ?? null,
      },
      { source: "registration" },
    );

    // A disk failure after create must not lose the registration.
    let photosSaved = 0;
    let logoSaved = false;
    let videosSaved = 0;
    const photoErrors: string[] = [];
    try {
      const { saved, errors } = await saveImages(vendor.id, prepared.images);
      photoErrors.push(...errors);
      if (saved.length > 0) {
        await addVendorImages(
          vendor.id,
          saved.map((storagePath) => ({ storagePath, altText: vendor.businessName })),
        );
        photosSaved = saved.length;
      }
    } catch (err) {
      console.error(err);
      photoErrors.push("Your service images could not be saved. Send them to the administrator.");
    }
    try {
      const { saved, errors } = await saveImages(vendor.id, logoPrepared.images);
      photoErrors.push(...errors);
      if (saved[0]) {
        await setVendorLogo(vendor.id, saved[0]);
        logoSaved = true;
      }
    } catch (err) {
      console.error(err);
      photoErrors.push("Your business logo could not be saved. Send it to the administrator.");
    }
    try {
      const { saved, errors } = await saveVideos(vendor.id, videosPrepared.videos);
      photoErrors.push(...errors);
      if (saved.length > 0) {
        await addVendorVideos(vendor.id, saved);
        videosSaved = saved.length;
      }
    } catch (err) {
      console.error(err);
      photoErrors.push("Your videos could not be saved. Send them to the administrator.");
    }

    let emailVerifySent = false;
    const verifyErrors: string[] = [];
    try {
      const sent = await issueRegistrationVerifications(vendor.id);
      emailVerifySent = sent.emailSent;
      if (sent.emailError) verifyErrors.push(sent.emailError);
    } catch (err) {
      console.error(err);
      verifyErrors.push(
        "The email verification link could not be sent. Contact support if you do not receive it.",
      );
    }

    revalidatePath("/admin");
    revalidatePath("/admin/vendors");

    await logAudit({
      action: AuditActions.VENDOR_REGISTER,
      actorType: "PUBLIC",
      actorLabel: d.email || d.whatsappNumber || d.businessName,
      entityType: "Vendor",
      entityId: vendor.id,
      whatChanged: "Vendor registered",
      from: null,
      to: vendor.status,
      metadata: {
        businessName: vendor.businessName,
        categoryId: d.categoryId,
        state: d.state,
        photosSaved,
        logoSaved,
        videosSaved,
        emailVerifySent,
      },
      ip,
    });
    if (videosSaved > 0) {
      await logAudit({
        action: AuditActions.VENDOR_VIDEOS_ADD,
        actorType: "PUBLIC",
        actorLabel: d.email || d.whatsappNumber || d.businessName,
        entityType: "Vendor",
        entityId: vendor.id,
        whatChanged: "Vendor videos added",
        to: String(videosSaved),
        metadata: { businessName: vendor.businessName },
        ip,
      });
    }
    logger.info("vendor.registered", {
      vendorId: vendor.id,
      photosSaved,
      videosSaved,
      logoSaved,
    });

    return success({
      vendorId: vendor.id,
      photosSaved,
      videosSaved,
      emailVerifySent,
      photoErrors: photoErrors.length ? photoErrors : undefined,
      verifyErrors: verifyErrors.length ? verifyErrors : undefined,
    });
  } catch (err) {
    const result = toFailure<RegisterData>(err);
    return { ...result, data: { values } };
  }
}