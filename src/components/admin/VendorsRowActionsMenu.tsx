/**
 * Per-row overflow menu on the vendors table (portaled).
 * Options mirror the vendor shop view for the current status (no delete).
 */
"use client";

import Link from "next/link";
import { useRef, type Ref } from "react";
import { PortalMenu } from "@/components/ui/PortalMenu";
import type { VendorRow } from "@/types/vendor-row";
import { getVendorModerationCapabilities } from "@/utils/vendor-moderation-capabilities";

type VendorsRowActionsMenuProps = {
  vendor: VendorRow;
  open: boolean;
  menuRef?: Ref<HTMLDivElement>;
  onToggle: () => void;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
  onSuspend: () => void;
  onRestore: () => void;
  onReopen: () => void;
  onResendVerification: () => void;
};

const menuItemClass =
  "flex w-full items-center gap-2 px-3 py-1.5 text-left text-foreground hover:bg-[#faf8f2]";

export function VendorsRowActionsMenu({
  vendor,
  open,
  menuRef,
  onToggle,
  onClose,
  onApprove,
  onReject,
  onSuspend,
  onRestore,
  onReopen,
  onResendVerification,
}: VendorsRowActionsMenuProps) {
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const capabilities = getVendorModerationCapabilities(vendor);

  function setRootRef(node: HTMLDivElement | null) {
    if (typeof menuRef === "function") menuRef(node);
    else if (menuRef) (menuRef as { current: HTMLDivElement | null }).current = node;
  }

  return (
    <div ref={setRootRef} className="relative">
      <button
        ref={anchorRef}
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded-md text-[#7a748c] transition hover:bg-[#f5f2ea]"
        aria-label={`Actions for ${vendor.businessName}`}
        aria-expanded={open}
        onClick={onToggle}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
          <circle cx="5" cy="12" r="1.5" />
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="19" cy="12" r="1.5" />
        </svg>
      </button>

      <PortalMenu open={open} anchorRef={anchorRef} onClose={onClose} width={208}>
        <Link
          href={`/admin/vendors/${vendor.id}`}
          role="menuitem"
          className={menuItemClass}
          onClick={onClose}
        >
          View
        </Link>

        {capabilities.canEdit ? (
          <Link
            href={`/admin/vendors/${vendor.id}/edit`}
            role="menuitem"
            className={menuItemClass}
            onClick={onClose}
          >
            Edit listing
          </Link>
        ) : null}

        {capabilities.canResendEmail || capabilities.canResendWhatsapp ? (
          <button
            type="button"
            role="menuitem"
            className={menuItemClass}
            onClick={() => {
              onClose();
              onResendVerification();
            }}
          >
            {capabilities.canResendEmail
              ? "Resend email link"
              : "Resend WhatsApp link"}
          </button>
        ) : null}

        {capabilities.canApprove ? (
          <button
            type="button"
            role="menuitem"
            className={menuItemClass}
            onClick={() => {
              onClose();
              onApprove();
            }}
          >
            Approve
          </button>
        ) : null}

        {capabilities.canReject ? (
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#E85A4F] hover:bg-red-50"
            onClick={() => {
              onClose();
              onReject();
            }}
          >
            Reject
          </button>
        ) : null}

        {capabilities.canReopen ? (
          <button
            type="button"
            role="menuitem"
            className={menuItemClass}
            onClick={() => {
              onClose();
              onReopen();
            }}
          >
            Send back to pending
          </button>
        ) : null}

        {capabilities.canSuspend ? (
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#E85A4F] hover:bg-red-50"
            onClick={() => {
              onClose();
              onSuspend();
            }}
          >
            Suspend
          </button>
        ) : null}

        {capabilities.canRestore ? (
          <button
            type="button"
            role="menuitem"
            className={menuItemClass}
            onClick={() => {
              onClose();
              onRestore();
            }}
          >
            Restore
          </button>
        ) : null}
      </PortalMenu>
    </div>
  );
}
