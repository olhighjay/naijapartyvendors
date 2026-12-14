/**
 * Per-row actions for Internal Users (portaled so the menu is not clipped).
 * Invited: Resend / Revoke invitation.
 * Active / Suspended (non–Super Admin): Suspend or Activate + Delete.
 * Super Admin: no destructive actions.
 */
"use client";

import { useRef, type Ref } from "react";
import { PortalMenu } from "@/components/ui/PortalMenu";
import type { InternalAdminRow } from "@/types/internal-admin-row";

type InternalUsersRowActionsMenuProps = {
  admin: InternalAdminRow;
  isSelf: boolean;
  open: boolean;
  menuRef?: Ref<HTMLDivElement>;
  onToggle: () => void;
  onClose: () => void;
  onSuspend: () => void;
  onActivate: () => void;
  onDelete: () => void;
  onResendInvite: () => void;
  onRevokeInvite: () => void;
};

const menuItemClass =
  "flex w-full items-center gap-2 px-3 py-1.5 text-left text-foreground hover:bg-[#faf8f2]";

export function InternalUsersRowActionsMenu({
  admin,
  isSelf,
  open,
  menuRef,
  onToggle,
  onClose,
  onSuspend,
  onActivate,
  onDelete,
  onResendInvite,
  onRevokeInvite,
}: InternalUsersRowActionsMenuProps) {
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const isSuperAdmin = admin.role === "SUPER_ADMIN";
  const isInvited = admin.status === "INVITED";
  const actionsDisabled = isSelf || isSuperAdmin;

  function setRootRef(node: HTMLDivElement | null) {
    if (typeof menuRef === "function") menuRef(node);
    else if (menuRef) (menuRef as { current: HTMLDivElement | null }).current = node;
  }

  return (
    <div
      ref={(node) => {
        setRootRef(node);
      }}
      className="relative"
      data-menu-root={open ? "true" : undefined}
    >
      <button
        ref={anchorRef}
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded-md text-[#7a748c] transition hover:bg-[#f5f2ea] disabled:cursor-not-allowed disabled:opacity-40"
        aria-label={`Actions for ${admin.name}`}
        aria-expanded={open}
        onClick={onToggle}
        disabled={actionsDisabled}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
          <circle cx="5" cy="12" r="1.5" />
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="19" cy="12" r="1.5" />
        </svg>
      </button>

      {!actionsDisabled ? (
        <PortalMenu
          open={open}
          anchorRef={anchorRef}
          panelRef={panelRef}
          onClose={onClose}
          width={192}
        >
          {isInvited ? (
            <>
              <button
                type="button"
                role="menuitem"
                className={menuItemClass}
                onClick={() => {
                  onClose();
                  onResendInvite();
                }}
              >
                Resend invitation
              </button>
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#E85A4F] hover:bg-red-50"
                onClick={() => {
                  onClose();
                  onRevokeInvite();
                }}
              >
                Revoke invitation
              </button>
            </>
          ) : (
            <>
              {admin.status === "ACTIVE" ? (
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={() => {
                    onClose();
                    onSuspend();
                  }}
                >
                  Suspend
                </button>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={() => {
                    onClose();
                    onActivate();
                  }}
                >
                  Activate
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#E85A4F] hover:bg-red-50"
                onClick={() => {
                  onClose();
                  onDelete();
                }}
              >
                Delete
              </button>
            </>
          )}
        </PortalMenu>
      ) : null}
    </div>
  );
}
