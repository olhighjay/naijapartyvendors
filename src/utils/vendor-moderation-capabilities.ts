/**
 * Derive moderation button visibility from status + email verification.
 * Mirrors the vendor shop view rules so the table stays consistent.
 */
import type { VendorModerationCapabilities } from "@/types/vendor-moderation-capabilities";
import type { VendorStatusFields } from "@/types/vendor-status";
import { getVendorProcessStatus } from "@/utils/vendor-status";

/**
 * @param vendor - Needs status + optional email verification timestamp
 */
export function getVendorModerationCapabilities(
  vendor: VendorStatusFields,
): VendorModerationCapabilities {
  const process = getVendorProcessStatus(vendor);
  const emailVerified = Boolean(vendor.emailVerifiedAt);
  const isApproved = vendor.status === "APPROVED";
  const isPending = vendor.status === "PENDING";
  const isRejected = vendor.status === "REJECTED";
  const isSuspended = vendor.status === "SUSPENDED";

  return {
    canEdit: isApproved,
    canApprove: emailVerified && (isPending || isRejected),
    canReject: emailVerified && isPending,
    canSuspend: isApproved,
    canRestore: isSuspended,
    canReopen: isRejected,
    canResendEmail: process === "pending_email",
  };
}

/**
 * Count how many vendors in a selection support each moderation action.
 * Used by the bulk actions bar to show only relevant controls.
 */
export function countVendorModerationCapabilities(
  vendors: VendorStatusFields[],
): Record<keyof VendorModerationCapabilities, number> {
  const counts: Record<keyof VendorModerationCapabilities, number> = {
    canEdit: 0,
    canApprove: 0,
    canReject: 0,
    canSuspend: 0,
    canRestore: 0,
    canReopen: 0,
    canResendEmail: 0,
  };

  for (const vendor of vendors) {
    const capabilities = getVendorModerationCapabilities(vendor);
    for (const key of Object.keys(counts) as Array<keyof VendorModerationCapabilities>) {
      if (capabilities[key]) counts[key] += 1;
    }
  }

  return counts;
}
