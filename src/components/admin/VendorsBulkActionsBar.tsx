/**
 * Sticky selection toolbar for the vendors table.
 * Shows only mass actions that apply to at least one selected row,
 * using the same eligibility rules as the vendor shop view.
 */
"use client";

import type { VendorRow } from "@/types/vendor-row";
import { countVendorModerationCapabilities } from "@/utils/vendor-moderation-capabilities";

type VendorsBulkActionsBarProps = {
  selectedVendors: VendorRow[];
  busy: boolean;
  onClear: () => void;
  onApprove: () => void;
  onReject: () => void;
  onSuspend: () => void;
  onRestore: () => void;
  onReopen: () => void;
  onResendVerification: () => void;
};

const bulkButtonClass =
  "inline-flex h-8 items-center rounded-md px-2.5 text-xs font-semibold transition disabled:opacity-50";

export function VendorsBulkActionsBar({
  selectedVendors,
  busy,
  onClear,
  onApprove,
  onReject,
  onSuspend,
  onRestore,
  onReopen,
  onResendVerification,
}: VendorsBulkActionsBarProps) {
  const count = selectedVendors.length;
  if (count === 0) return null;

  const capabilities = countVendorModerationCapabilities(selectedVendors);
  const canResend =
    capabilities.canResendEmail + capabilities.canResendWhatsapp;

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-[#F9FAFB] px-3 py-2">
      <p className="mr-1 text-xs font-semibold text-foreground">
        {count} selected
      </p>

      {capabilities.canApprove > 0 ? (
        <button
          type="button"
          disabled={busy}
          onClick={onApprove}
          className={`${bulkButtonClass} bg-primary text-primary-foreground hover:bg-primary/90`}
        >
          Approve ({capabilities.canApprove})
        </button>
      ) : null}

      {capabilities.canReject > 0 ? (
        <button
          type="button"
          disabled={busy}
          onClick={onReject}
          className={`${bulkButtonClass} bg-[#E85A4F] text-white hover:bg-[#d44d43]`}
        >
          Reject ({capabilities.canReject})
        </button>
      ) : null}

      {capabilities.canSuspend > 0 ? (
        <button
          type="button"
          disabled={busy}
          onClick={onSuspend}
          className={`${bulkButtonClass} bg-[#E85A4F] text-white hover:bg-[#d44d43]`}
        >
          Suspend ({capabilities.canSuspend})
        </button>
      ) : null}

      {capabilities.canRestore > 0 ? (
        <button
          type="button"
          disabled={busy}
          onClick={onRestore}
          className={`${bulkButtonClass} bg-primary text-primary-foreground hover:bg-primary/90`}
        >
          Restore ({capabilities.canRestore})
        </button>
      ) : null}

      {capabilities.canReopen > 0 ? (
        <button
          type="button"
          disabled={busy}
          onClick={onReopen}
          className={`${bulkButtonClass} border border-border bg-white text-foreground hover:bg-white/80`}
        >
          Send to pending ({capabilities.canReopen})
        </button>
      ) : null}

      {canResend > 0 ? (
        <button
          type="button"
          disabled={busy}
          onClick={onResendVerification}
          className={`${bulkButtonClass} border border-border bg-white text-foreground hover:bg-white/80`}
        >
          Resend verification ({canResend})
        </button>
      ) : null}

      <button
        type="button"
        disabled={busy}
        onClick={onClear}
        className={`${bulkButtonClass} ml-auto text-muted hover:text-foreground`}
      >
        Clear selection
      </button>
    </div>
  );
}
