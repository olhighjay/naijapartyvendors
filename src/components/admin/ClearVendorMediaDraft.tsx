"use client";

import { useEffect } from "react";
import { clearVendorEditMediaDraft } from "@/components/admin/vendor-edit-media-draft";

/** Clears in-memory edit media drafts after landing on the vendor view. */
export function ClearVendorMediaDraft({ vendorId }: { vendorId: string }) {
  useEffect(() => {
    clearVendorEditMediaDraft(vendorId);
  }, [vendorId]);
  return null;
}
