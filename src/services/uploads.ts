import { randomUUID } from "node:crypto";
import { mkdir, rm, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  MAX_IMAGE_BYTES,
  MAX_VENDOR_IMAGES,
  MAX_VENDOR_VIDEOS,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_DURATION_SECONDS,
  type AllowedImageType,
  type AllowedVideoType,
} from "@/utils/media";
import { readVideoDurationSeconds } from "@/utils/video-duration";

/**
 * Files live outside the executable code, under `uploads/media/{vendorId}/`
 * (project root). `storagePath` in the database is the public URL path that
 * the `/uploads/media/[...path]` route serves, e.g.
 * `/uploads/media/{vendorId}/{uuid}.jpg`, so it can be used directly as <img src>.
 */
export const UPLOADS_ROOT = path.join(/* turbopackIgnore: true */ process.cwd(), "uploads");

const EXT: Record<AllowedImageType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const VIDEO_EXT: Record<AllowedVideoType, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
};

/** Detect the real type from magic bytes, ignoring the client-declared type. */
export function sniffImageType(buf: Uint8Array): AllowedImageType | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => buf[i] === b)
  ) {
    return "image/png";
  }
  if (
    buf.length >= 12 &&
    String.fromCharCode(...buf.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...buf.slice(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export type PreparedImage = {
  buffer: Buffer;
  type: AllowedImageType;
  originalName: string;
};

/** The File entries in a FormData field that actually contain a file. */
export function filesFromFormData(formData: FormData, field: string): File[] {
  return formData
    .getAll(field)
    .filter((v): v is File => typeof v !== "string" && v.size > 0);
}

/**
 * Validate files (count, size, real type) without writing anything.
 * `existingCount` is how many photos the vendor already has.
 */
export async function prepareImages(
  files: File[],
  existingCount = 0,
): Promise<{ images: PreparedImage[]; errors: string[] }> {
  const errors: string[] = [];
  if (existingCount + files.length > MAX_VENDOR_IMAGES) {
    errors.push(`You can upload at most ${MAX_VENDOR_IMAGES} photos in total.`);
    return { images: [], errors };
  }

  const images: PreparedImage[] = [];
  for (const file of files) {
    if (file.size > MAX_IMAGE_BYTES) {
      errors.push(`${file.name}: larger than 5 MB.`);
      continue;
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const type = sniffImageType(buffer);
    if (!type) {
      errors.push(`${file.name}: only JPEG, PNG, or WebP images are allowed.`);
      continue;
    }
    images.push({ buffer, type, originalName: file.name });
  }
  return { images, errors };
}

function vendorDir(vendorId: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(vendorId)) throw new Error("Invalid vendor id.");
  return path.join(UPLOADS_ROOT, "media", vendorId);
}

/** Write prepared images; a failing file does not stop the others. */
export async function saveImages(vendorId: string, images: PreparedImage[]) {
  const dir = vendorDir(vendorId);
  const saved: string[] = [];
  const errors: string[] = [];
  if (images.length === 0) return { saved, errors };

  await mkdir(dir, { recursive: true });
  for (const img of images) {
    const name = `${randomUUID()}.${EXT[img.type]}`;
    try {
      await writeFile(path.join(dir, name), img.buffer);
      saved.push(`/uploads/media/${vendorId}/${name}`);
    } catch (err) {
      console.error(err);
      errors.push(`${img.originalName}: could not be saved.`);
    }
  }
  return { saved, errors };
}

/** Detect MP4 / WebM from magic bytes (ignores client-declared MIME). */
export function sniffVideoType(buf: Uint8Array): AllowedVideoType | null {
  if (buf.length >= 12) {
    const box = String.fromCharCode(...buf.slice(4, 8));
    if (box === "ftyp") return "video/mp4";
  }
  // EBML header 1A 45 DF A3
  if (
    buf.length >= 4 &&
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return "video/webm";
  }
  return null;
}

export type PreparedVideo = {
  buffer: Buffer;
  type: AllowedVideoType;
  originalName: string;
  durationSeconds: number;
};

/**
 * Validate short videos (count, size, real type, duration ≤ 10s).
 * `existingCount` is how many videos the vendor already has.
 * `durationHints` (same order as files) is used only when the container
 * has no readable duration metadata (common for some WebM exports).
 */
export async function prepareVideos(
  files: File[],
  existingCount = 0,
  durationHints: number[] = [],
): Promise<{ videos: PreparedVideo[]; errors: string[] }> {
  const errors: string[] = [];
  if (existingCount + files.length > MAX_VENDOR_VIDEOS) {
    errors.push(`You can upload at most ${MAX_VENDOR_VIDEOS} videos in total.`);
    return { videos: [], errors };
  }

  const videos: PreparedVideo[] = [];
  for (const [index, file] of files.entries()) {
    if (file.size > MAX_VIDEO_BYTES) {
      errors.push(`${file.name}: larger than 20 MB.`);
      continue;
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const type = sniffVideoType(buffer);
    if (!type) {
      errors.push(`${file.name}: only MP4 or WebM videos are allowed.`);
      continue;
    }
    const parsed = readVideoDurationSeconds(buffer, type);
    const hint = durationHints[index];
    const duration =
      parsed != null && Number.isFinite(parsed) && parsed > 0
        ? parsed
        : hint != null && Number.isFinite(hint) && hint > 0
          ? hint
          : null;
    if (duration == null) {
      errors.push(`${file.name}: could not read video duration.`);
      continue;
    }
    if (duration > MAX_VIDEO_DURATION_SECONDS + 0.05) {
      errors.push(
        `${file.name}: must be ${MAX_VIDEO_DURATION_SECONDS} seconds or shorter (got ${duration.toFixed(1)}s).`,
      );
      continue;
    }
    videos.push({
      buffer,
      type,
      originalName: file.name,
      durationSeconds: Math.round(duration * 10) / 10,
    });
  }
  return { videos, errors };
}

/** Write prepared videos; a failing file does not stop the others. */
export async function saveVideos(vendorId: string, videos: PreparedVideo[]) {
  const dir = vendorDir(vendorId);
  const saved: { storagePath: string; durationSeconds: number }[] = [];
  const errors: string[] = [];
  if (videos.length === 0) return { saved, errors };

  await mkdir(dir, { recursive: true });
  for (const video of videos) {
    const name = `${randomUUID()}.${VIDEO_EXT[video.type]}`;
    try {
      await writeFile(path.join(dir, name), video.buffer);
      saved.push({
        storagePath: `/uploads/media/${vendorId}/${name}`,
        durationSeconds: video.durationSeconds,
      });
    } catch (err) {
      console.error(err);
      errors.push(`${video.originalName}: could not be saved.`);
    }
  }
  return { saved, errors };
}

/** Resolve a storagePath to an absolute path, refusing anything outside the root. */
export function resolveStoragePath(storagePath: string): string | null {
  const relative = storagePath.replace(/^\/?uploads\//, "");
  const abs = path.resolve(UPLOADS_ROOT, relative);
  return abs.startsWith(UPLOADS_ROOT + path.sep) ? abs : null;
}

export async function deleteStoredFile(storagePath: string) {
  const abs = resolveStoragePath(storagePath);
  if (!abs) return;
  await unlink(abs).catch(() => undefined);
}

export async function deleteVendorUploads(vendorId: string) {
  await rm(vendorDir(vendorId), { recursive: true, force: true }).catch(() => undefined);
}

function adminAvatarDir(adminId: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(adminId)) throw new Error("Invalid admin id.");
  // Served by the existing /uploads/media/[...path] route
  return path.join(UPLOADS_ROOT, "media", "admins", adminId);
}

/**
 * Save one profile photo for an admin.
 * Returns the public `/uploads/media/admins/{id}/…` path.
 */
export async function saveAdminAvatar(
  adminId: string,
  image: PreparedImage,
): Promise<{ path: string } | { error: string }> {
  const dir = adminAvatarDir(adminId);
  await mkdir(dir, { recursive: true });
  const name = `${randomUUID()}.${EXT[image.type]}`;
  try {
    await writeFile(path.join(dir, name), image.buffer);
    return { path: `/uploads/media/admins/${adminId}/${name}` };
  } catch (err) {
    console.error(err);
    return { error: `${image.originalName}: could not be saved.` };
  }
}

export async function deleteAdminUploads(adminId: string) {
  await rm(adminAvatarDir(adminId), { recursive: true, force: true }).catch(() => undefined);
}
