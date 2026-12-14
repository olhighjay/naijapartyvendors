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
  pending_whatsapp: {
    label: "Pending WhatsApp verification",
    className: "bg-[#E0F2FE] text-[#0284C7]", // light blue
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
 * Derive the process stage from DB status + verification timestamps.
 *
 * Priority:
 * 1. APPROVED → active
 * 2. REJECTED / SUSPENDED → inactive
 * 3. Otherwise (usually PENDING): walk the verification pipeline
 *
 * @param vendor - Object with at least `status` and optional verify timestamps
 * @returns One of the VendorProcessStatus keys
 */
export function getVendorProcessStatus(
  vendor: VendorStatusFields,
): VendorProcessStatus {
  if (vendor.status === "APPROVED") return "active";
  if (vendor.status === "REJECTED" || vendor.status === "SUSPENDED") {
    return "inactive";
  }
  // Still in the onboarding / review pipeline
  if (!vendor.emailVerifiedAt) return "pending_email";
  if (!vendor.whatsappVerifiedAt) return "pending_whatsapp";
  return "pending_review"; // both verified, waiting on admin
}

/**
 * Convenience: process stage → { label, className } for rendering a badge.
 *
 * @param vendor - Same fields as getVendorProcessStatus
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
  { value: "pending_whatsapp", label: "Pending WhatsApp verification" },
  { value: "pending_review", label: "Pending review" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];
