/** Upload limits. Safe to import from client code. */
export const MAX_VENDOR_IMAGES = 10;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

/** Short promo videos on vendor create (optional). */
export const MAX_VENDOR_VIDEOS = 2;
export const MAX_VIDEO_DURATION_SECONDS = 10;
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024; // 20 MB
export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm"] as const;
export type AllowedVideoType = (typeof ALLOWED_VIDEO_TYPES)[number];
