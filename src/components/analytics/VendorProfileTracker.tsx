"use client";

import { useEffect } from "react";
import { trackEvent } from "@/utils/analytics";

/** Fires a GA4 view_vendor_profile event once when the public profile mounts. */
export function VendorProfileTracker({ vendorId }: { vendorId: string }) {
  useEffect(() => {
    trackEvent("view_vendor_profile", { vendor_id: vendorId });
  }, [vendorId]);
  return null;
}
