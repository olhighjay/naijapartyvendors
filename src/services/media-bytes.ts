/**
 * Load vendor media bytes for Open Graph / SEO image generation.
 * Crawlers need a stable image URL on our domain; private buckets redirect.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  getObjectBytes,
  isObjectStorageEnabled,
  objectKeyFromStoragePath,
} from "@/services/object-storage";

export type MediaBytes = {
  bytes: Buffer;
  contentType: string;
};

function contentTypeFromPath(filePath: string) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/jpeg";
}

export async function loadMediaBytes(
  storagePath: string | null | undefined,
): Promise<MediaBytes | null> {
  const value = storagePath?.trim();
  if (!value) return null;

  if (/^https?:\/\//i.test(value)) {
    try {
      const res = await fetch(value, { cache: "force-cache" });
      if (!res.ok) return null;
      const bytes = Buffer.from(await res.arrayBuffer());
      return {
        bytes,
        contentType: res.headers.get("content-type") || contentTypeFromPath(value),
      };
    } catch {
      return null;
    }
  }

  if (isObjectStorageEnabled()) {
    const key = objectKeyFromStoragePath(value);
    if (key) return getObjectBytes(key);
  }

  if (value.startsWith("/uploads/")) {
    const relative = value.replace(/^\/+/, "");
    if (relative.includes("..")) return null;
    try {
      const filePath = path.join(process.cwd(), relative);
      const bytes = await readFile(filePath);
      return { bytes, contentType: contentTypeFromPath(filePath) };
    } catch {
      return null;
    }
  }

  return null;
}
