/**
 * Stable Open Graph image for a public vendor page.
 * Serves the cover (or logo) from our domain so crawlers are not blocked by
 * private-bucket redirects or short-lived signed URLs.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { loadMediaBytes } from "@/services/media-bytes";
import { getPublicVendorBySlug } from "@/services/vendors";
import { vendorShareCoverPath } from "@/utils/vendor-share";

export const runtime = "nodejs";

type RouteProps = {
  params: Promise<{ slug: string }>;
};

async function logoFallback() {
  const bytes = await readFile(
    path.join(process.cwd(), "public", "images", "logo.png"),
  );
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}

export async function GET(_request: Request, { params }: RouteProps) {
  const { slug } = await params;
  const vendor = await getPublicVendorBySlug(slug);
  if (!vendor) {
    return new NextResponse("Not found", { status: 404 });
  }

  const coverPath = vendorShareCoverPath(vendor);
  const media = coverPath ? await loadMediaBytes(coverPath) : null;
  if (!media || media.bytes.length === 0) {
    return logoFallback();
  }

  const contentType = media.contentType.startsWith("image/")
    ? media.contentType
    : "image/jpeg";

  return new NextResponse(new Uint8Array(media.bytes), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
