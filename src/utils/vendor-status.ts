/**
 * Helpers that turn raw Vendor DB fields into admin UI labels + Tailwind classes.
 */
import type {
  VendorProcessStatus,
  VendorStatusFields,
} from "@/types/vendor-status";

// Re-export types so existing `import { … } from "@/utils/vendor-status"` keeps working
export type { VendorProcessStatus, VendorStatusFields };

/**
 * Map each process stage to:
 * - `label`     — human-readable text on the badge
 * - `className` — background + text color (Tailwind arbitrary values)
 */
const STYLES: Record<
  VendorProcessStatus,
  { label: string; className: string }
> = {
  pending_email: {
    label: "Pending email verification",
    className: "bg-[#EDE9FE] text-[#7C3AED]", // purple
  },
  pending_review: {
    label: "Pending review",
    className: "bg-[#FDE9CE80] text-[#F79009]", // amber (80 = alpha)
  },
  active: {
    label: "Active",
    className: "bg-[#D0F1E180] text-[#12B76A]", // green
  },
  inactive: {
    label: "Inactive",
    className: "bg-[#F9D1D380] text-[#E31B23]", // red
  },
};

/**
 * Derive the process stage from DB status + email verification.
 *
 * Priority:
 * 1. APPROVED → active
 * 2. REJECTED / SUSPENDED → inactive
 * 3. Otherwise (usually PENDING): email pipeline → review
 */
export function getVendorProcessStatus(
  vendor: VendorStatusFields,
): VendorProcessStatus {
  if (vendor.status === "APPROVED") return "active";
  if (vendor.status === "REJECTED" || vendor.status === "SUSPENDED") {
    return "inactive";
  }
  if (!vendor.emailVerifiedAt) return "pending_email";
  return "pending_review";
}

/**
 * Convenience: process stage → { label, className } for rendering a badge.
 */
export function vendorProcessPresentation(vendor: VendorStatusFields) {
  return STYLES[getVendorProcessStatus(vendor)];
}

/**
 * Options for the vendors toolbar status `<select>`.
 * `value` is what gets put in the URL query string (`?status=pending_email`).
 */
export const VENDOR_PROCESS_FILTERS: Array<{
  value: VendorProcessStatus;
  label: string;
}> = [
  { value: "pending_email", label: "Pending email verification" },
  { value: "pending_review", label: "Pending review" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];
