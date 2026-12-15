import { NextResponse } from "next/server";
import {
  getSignedObjectUrl,
  isObjectStorageEnabled,
  isPrivateObjectStorage,
} from "@/services/object-storage";

type RouteProps = {
  params: Promise<{ path: string[] }>;
};

/**
 * Private-bucket media: redirect to a short-lived signed S3 URL.
 * Bytes are served by Tigris/R2/B2 — the VPS only issues the redirect.
 */
export async function GET(_request: Request, { params }: RouteProps) {
  if (!isObjectStorageEnabled() || !isPrivateObjectStorage()) {
    return new NextResponse("Not found", { status: 404 });
  }

  const segments = (await params).path ?? [];
  if (segments.length === 0 || segments.some((s) => !s || s.includes(".."))) {
    return new NextResponse("Not found", { status: 404 });
  }

  const key = segments.join("/");
  try {
    const url = await getSignedObjectUrl(key);
    return NextResponse.redirect(url, 302);
  } catch (err) {
    console.error(err);
    return new NextResponse("Not found", { status: 404 });
  }
}
