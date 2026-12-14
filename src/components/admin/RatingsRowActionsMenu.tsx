/**
 * Per-rating overflow menu (portaled): flag, unflag, delete/restore, ban/unban.
 */
"use client";

import { useRef, type Ref } from "react";
import { PortalMenu } from "@/components/ui/PortalMenu";
import type { RatingStatus, ReviewerStatus } from "@/generated/prisma/client";

type RatingsRowActionsMenuProps = {
  reviewerName: string;
  status: RatingStatus;
  reviewerStatus: ReviewerStatus;
  open: boolean;
  menuRef?: Ref<HTMLDivElement>;
  disabled?: boolean;
  onToggle: () => void;
  onClose: () => void;
  onFlag: () => void;
  onUnflag: () => void;
  onDelete: () => void;
  onRestore: () => void;
  onBanReviewer: () => void;
  onUnbanReviewer: () => void;
};

const menuItemClass =
  "flex w-full items-center gap-2 px-3 py-1.5 text-left text-foreground hover:bg-[#faf8f2]";

const dangerItemClass =
  "flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#E85A4F] hover:bg-red-50";

export function RatingsRowActionsMenu({
  reviewerName,
  status,
  reviewerStatus,
  open,
  menuRef,
  disabled = false,
  onToggle,
  onClose,
  onFlag,
  onUnflag,
  onDelete,
  onRestore,
  onBanReviewer,
  onUnbanReviewer,
}: RatingsRowActionsMenuProps) {
  const anchorRef = useRef<HTMLButtonElement | null>(null);

  function setRootRef(node: HTMLDivElement | null) {
    if (typeof menuRef === "function") menuRef(node);
    else if (menuRef) (menuRef as { current: HTMLDivElement | null }).current = node;
  }

  return (
    <div ref={setRootRef} className="relative">
      <button
        ref={anchorRef}
        type="button"
        className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f5f2ea] text-foreground ring-1 ring-border transition hover:bg-[#ebe6da] disabled:cursor-not-allowed disabled:opacity-40"
        aria-label={`Actions for review by ${reviewerName}`}
        aria-expanded={open}
        disabled={disabled}
        onClick={onToggle}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>

      <PortalMenu open={open} anchorRef={anchorRef} onClose={onClose} width={176}>
        {status !== "DELETED" ? (
          <>
            {status === "FLAGGED" ? (
              <button
                type="button"
                role="menuitem"
                className={menuItemClass}
                onClick={() => {
                  onClose();
                  onUnflag();
                }}
              >
                Unflag
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                className={menuItemClass}
                onClick={() => {
                  onClose();
                  onFlag();
                }}
              >
                Flag
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              className={dangerItemClass}
              onClick={() => {
                onClose();
                onDelete();
              }}
            >
              Delete
            </button>
          </>
        ) : (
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
        )}

        <div className="my-1 border-t border-border" role="separator" />

        {reviewerStatus === "BANNED" ? (
          <button
            type="button"
            role="menuitem"
            className={menuItemClass}
            onClick={() => {
              onClose();
              onUnbanReviewer();
            }}
          >
            Unban reviewer
          </button>
        ) : (
          <button
            type="button"
            role="menuitem"
            className={dangerItemClass}
            onClick={() => {
              onClose();
              onBanReviewer();
            }}
          >
            Ban reviewer
          </button>
        )}
      </PortalMenu>
    </div>
  );
}
