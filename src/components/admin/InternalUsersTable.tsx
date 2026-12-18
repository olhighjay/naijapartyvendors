/**
 * Table of internal admin accounts with invite / suspend / delete actions.
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  deleteAdminAction,
  disableAdminAction,
  enableAdminAction,
  resendAdminInviteAction,
  revokeAdminInviteAction,
} from "@/app/actions/admins-admin";
import { AdminAvatar } from "@/components/admin/AdminAvatar";
import { InternalUsersRowActionsMenu } from "@/components/admin/InternalUsersRowActionsMenu";
import { EmptyState } from "@/components/ui/EmptyState";
import { useConfirmDialogStore } from "@/stores/confirm-dialog-store";
import { useToastStore } from "@/stores/toast-store";
import type { InternalAdminRow } from "@/types/internal-admin-row";
import { adminRoleLabel, adminStatusLabel } from "@/utils/admin-role-label";

export function InternalUsersTable({
  admins,
  currentAdminId,
}: {
  admins: InternalAdminRow[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const askConfirmation = useConfirmDialogStore((state) => state.askConfirmation);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuRef.current?.contains(target)) return;
      // Portaled menus render on document.body, outside the row root
      if (
        target instanceof Element &&
        target.closest('[data-portal-menu="true"]')
      ) {
        return;
      }
      setOpenMenuId(null);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [openMenuId]);

  const rows = useMemo(
    () =>
      admins.map((admin, index) => ({
        admin,
        serialNumber: index + 1,
      })),
    [admins],
  );

  async function onSuspend(admin: InternalAdminRow) {
    const confirmed = await askConfirmation({
      title: "Suspend user",
      message: `Suspend “${admin.name}”? They will not be able to sign in until activated again.`,
      confirmLabel: "Suspend",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;

    const result = await disableAdminAction(admin.id);
    if (!result.ok) {
      showToast(result.error ?? "Could not suspend user.", "error");
      return;
    }
    showToast(`“${admin.name}” was suspended.`, "success");
    router.refresh();
  }

  async function onActivate(admin: InternalAdminRow) {
    const confirmed = await askConfirmation({
      title: "Activate user",
      message: `Activate “${admin.name}” so they can sign in again?`,
      confirmLabel: "Activate",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;

    const result = await enableAdminAction(admin.id);
    if (!result.ok) {
      showToast(result.error ?? "Could not activate user.", "error");
      return;
    }
    showToast(`“${admin.name}” was activated.`, "success");
    router.refresh();
  }

  async function onDelete(admin: InternalAdminRow) {
    const confirmed = await askConfirmation({
      title: "Delete user",
      message: `Permanently delete “${admin.name}”? This cannot be undone.`,
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;

    const result = await deleteAdminAction(admin.id);
    if (!result.ok) {
      showToast(result.error ?? "Could not delete user.", "error");
      return;
    }
    showToast(`“${admin.name}” was deleted.`, "success");
    router.refresh();
  }

  async function onResendInvite(admin: InternalAdminRow) {
    const confirmed = await askConfirmation({
      title: "Resend invitation",
      message: `Send a new activation email to ${admin.email}?`,
      confirmLabel: "Resend",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;

    const result = await resendAdminInviteAction(admin.id);
    if (!result.ok) {
      showToast(result.error ?? "Could not resend invitation.", "error");
      return;
    }
    showToast(`Invitation resent to ${admin.email}.`, "success");
    router.refresh();
  }

  async function onRevokeInvite(admin: InternalAdminRow) {
    const confirmed = await askConfirmation({
      title: "Revoke invitation",
      message: `Revoke the invitation for “${admin.name}”? Their invite link will stop working and the pending account will be removed.`,
      confirmLabel: "Revoke",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;

    const result = await revokeAdminInviteAction(admin.id);
    if (!result.ok) {
      showToast(result.error ?? "Could not revoke invitation.", "error");
      return;
    }
    showToast(`Invitation for “${admin.name}” was revoked.`, "success");
    router.refresh();
  }

  function statusClass(status: InternalAdminRow["status"]) {
    if (status === "ACTIVE") return "bg-[#D0F1E180] text-[#12B76A]";
    if (status === "INVITED") return "bg-[#FEF0C780] text-[#B54708]";
    return "bg-[#F9D1D380] text-[#E31B23]";
  }

  return (
    <div className="overflow-x-auto rounded-xl ring-1 ring-border">
      <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
        <thead className="bg-[#F9FAFB] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8b8499]">
          <tr>
            <th className="px-3 py-2.5">S/N</th>
            <th className="px-2 py-2.5">Name</th>
            <th className="px-2 py-2.5">Email</th>
            <th className="px-2 py-2.5">Role</th>
            <th className="px-2 py-2.5">Status</th>
            <th className="w-12 px-2 py-2.5">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-3 py-6">
                <EmptyState
                  variant="users"
                  title="No internal users yet"
                  description="Invite admins or support staff with + Add New. They’ll get an email to activate their account."
                  className="border-0 bg-transparent py-8"
                />
              </td>
            </tr>
          ) : (
            rows.map(({ admin, serialNumber }) => {
              const menuOpen = openMenuId === admin.id;
              const isSelf = admin.id === currentAdminId;
              return (
                <tr
                  key={admin.id}
                  className="border-t border-border/70 bg-white transition hover:bg-[#fcfbf7]"
                >
                  <td className="px-3 py-2.5 tabular-nums text-foreground/65">
                    {serialNumber}
                  </td>
                  <td className="px-2 py-2.5">
                    <div className="flex items-center gap-2">
                      <AdminAvatar
                        name={admin.name}
                        avatarPath={admin.avatarPath}
                        size="sm"
                      />
                      <span className="font-medium text-foreground">
                        {admin.name}
                        {isSelf ? (
                          <span className="ml-1.5 text-xs font-normal text-muted">
                            (you)
                          </span>
                        ) : null}
                      </span>
                    </div>
                  </td>
                  <td className="px-2 py-2.5 text-foreground/80">{admin.email}</td>
                  <td className="px-2 py-2.5 text-foreground/80">
                    {adminRoleLabel(admin.role)}
                  </td>
                  <td className="px-2 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-medium ${statusClass(admin.status)}`}
                    >
                      {adminStatusLabel(admin.status)}
                    </span>
                  </td>
                  <td className="relative px-2 py-2.5">
                    <InternalUsersRowActionsMenu
                      admin={admin}
                      isSelf={isSelf}
                      open={menuOpen}
                      menuRef={menuOpen ? menuRef : undefined}
                      onToggle={() =>
                        setOpenMenuId((id) => (id === admin.id ? null : admin.id))
                      }
                      onClose={() => setOpenMenuId(null)}
                      onSuspend={() => void onSuspend(admin)}
                      onActivate={() => void onActivate(admin)}
                      onDelete={() => void onDelete(admin)}
                      onResendInvite={() => void onResendInvite(admin)}
                      onRevokeInvite={() => void onRevokeInvite(admin)}
                    />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
