/**
 * Admin vendors data table (list view).
 * Row actions mirror the vendor shop view for the current status.
 * Selecting one or more rows reveals a mass-action bar.
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  adminResendVerificationAction,
  approveVendorAction,
  bulkVendorModerationAction,
  rejectVendorAction,
  reopenVendorAction,
  restoreVendorAction,
  suspendVendorAction,
} from "@/app/actions/vendors-admin";
import { VendorLogoAvatar } from "@/components/admin/VendorLogoAvatar";
import { VendorsBulkActionsBar } from "@/components/admin/VendorsBulkActionsBar";
import { VendorsPagination } from "@/components/admin/VendorsPagination";
import { VendorsRowActionsMenu } from "@/components/admin/VendorsRowActionsMenu";
import { EmptyState } from "@/components/ui/EmptyState";
import { useConfirmDialogStore } from "@/stores/confirm-dialog-store";
import { useRejectionPromptStore } from "@/stores/rejection-prompt-store";
import { useToastStore } from "@/stores/toast-store";
import type { VendorBulkActionKind } from "@/types/vendor-bulk-action";
import type { VendorRow } from "@/types/vendor-row";
import { truncate } from "@/utils/format";
import { vendorContactName } from "@/utils/vendor-contact-name";
import { vendorProcessPresentation } from "@/utils/vendor-status";
import { channelLabel } from "@/utils/verification";

export type { VendorRow };

export function VendorsTable({
  vendors,
  page,
  pageSize,
  total,
  canWrite = true,
}: {
  vendors: VendorRow[];
  page: number;
  pageSize: number;
  total: number;
  /** When false (Support role), hide bulk/moderation controls. */
  canWrite?: boolean;
}) {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const askConfirmation = useConfirmDialogStore((state) => state.askConfirmation);
  const askRejectionReason = useRejectionPromptStore(
    (state) => state.askRejectionReason,
  );

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuRef.current?.contains(target)) return;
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

  // Selection is filtered against the current page — no effect sync needed
  const selectedVendors = useMemo(
    () => vendors.filter((vendor) => selected.has(vendor.id)),
    [vendors, selected],
  );

  const allSelected =
    vendors.length > 0 && vendors.every((vendor) => selected.has(vendor.id));

  const rows = useMemo(
    () =>
      vendors.map((vendor, index) => ({
        vendor,
        serialNumber: (page - 1) * pageSize + index + 1,
      })),
    [vendors, page, pageSize],
  );

  function toggleAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(vendors.map((vendor) => vendor.id)));
  }

  function toggleOne(id: string) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function summarizeBulkResult(
    actionLabel: string,
    result: { succeeded: number; skipped: number; failed: number },
  ) {
    const parts = [`${result.succeeded} ${actionLabel}`];
    if (result.skipped > 0) parts.push(`${result.skipped} skipped`);
    if (result.failed > 0) parts.push(`${result.failed} failed`);
    return parts.join(", ") + ".";
  }

  async function runBulkAction(
    action: VendorBulkActionKind,
    actionLabel: string,
    reason?: string | null,
  ) {
    setBusy(true);
    try {
      const result = await bulkVendorModerationAction(
        selectedVendors.map((vendor) => vendor.id),
        action,
        reason,
      );
      if (!result.ok || !result.data) {
        showToast(result.error ?? "Bulk action failed.", "error");
        return;
      }
      const tone =
        result.data.failed > 0
          ? "error"
          : result.data.succeeded === 0
            ? "info"
            : "success";
      showToast(summarizeBulkResult(actionLabel, result.data), tone);
      setSelected(new Set());
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function onApproveOne(vendor: VendorRow) {
    const confirmed = await askConfirmation({
      title: "Approve business",
      message: `Are you sure you want to approve “${vendor.businessName}”?`,
      confirmLabel: "Approve",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;

    const result = await approveVendorAction(vendor.id);
    if (!result.ok) {
      showToast(result.error ?? "Approve failed.", "error");
      return;
    }
    showToast(`“${vendor.businessName}” was approved.`, "success");
    router.refresh();
  }

  async function onRejectOne(vendor: VendorRow) {
    const reason = await askRejectionReason({
      title: "Reject business",
      message: `Are you sure you want to reject “${vendor.businessName}”?`,
      confirmLabel: "Reject",
      cancelLabel: "Cancel",
      placeholder: "Optional reason for the rejection email…",
    });
    if (reason === null) return;

    const result = await rejectVendorAction(vendor.id, reason);
    if (!result.ok) {
      showToast(result.error ?? "Reject failed.", "error");
      return;
    }
    showToast(`“${vendor.businessName}” was rejected.`, "success");
    router.refresh();
  }

  async function onSuspendOne(vendor: VendorRow) {
    const confirmed = await askConfirmation({
      title: "Suspend account",
      message: `Suspend “${vendor.businessName}”? It will disappear from the public directory until restored.`,
      confirmLabel: "Suspend",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;

    const result = await suspendVendorAction(vendor.id);
    if (!result.ok) {
      showToast(result.error ?? "Suspend failed.", "error");
      return;
    }
    showToast(`“${vendor.businessName}” was suspended.`, "success");
    router.refresh();
  }

  async function onRestoreOne(vendor: VendorRow) {
    const confirmed = await askConfirmation({
      title: "Restore account",
      message: `Restore “${vendor.businessName}” to the public directory?`,
      confirmLabel: "Restore",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;

    const result = await restoreVendorAction(vendor.id);
    if (!result.ok) {
      showToast(result.error ?? "Restore failed.", "error");
      return;
    }
    showToast(`“${vendor.businessName}” was restored.`, "success");
    router.refresh();
  }

  async function onReopenOne(vendor: VendorRow) {
    const confirmed = await askConfirmation({
      title: "Send back to pending",
      message: `Move “${vendor.businessName}” back to pending review?`,
      confirmLabel: "Send to pending",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;

    const result = await reopenVendorAction(vendor.id);
    if (!result.ok) {
      showToast(result.error ?? "Could not reopen vendor.", "error");
      return;
    }
    showToast(`“${vendor.businessName}” was sent back to pending.`, "success");
    router.refresh();
  }

  async function onResendOne(vendor: VendorRow) {
    const confirmed = await askConfirmation({
      title: "Resend verification link",
      message: `Resend the outstanding verification link to “${vendor.businessName}”?`,
      confirmLabel: "Resend link",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;

    const result = await adminResendVerificationAction(vendor.id);
    if (!result.ok || !result.data) {
      showToast(result.error ?? "Could not resend the verification link.", "error");
      return;
    }
    showToast(
      `A new ${channelLabel(result.data.channel)} verification link was sent.`,
      "success",
    );
    router.refresh();
  }

  async function onBulkApprove() {
    const confirmed = await askConfirmation({
      title: "Approve selected",
      message: `Approve eligible vendors among the ${selectedVendors.length} selected? Only listings with a verified email will be approved.`,
      confirmLabel: "Approve",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;
    await runBulkAction("approve", "approved");
  }

  async function onBulkReject() {
    const reason = await askRejectionReason({
      title: "Reject selected",
      message: `Reject eligible vendors among the ${selectedVendors.length} selected? An optional reason can be included in each rejection email.`,
      confirmLabel: "Reject",
      cancelLabel: "Cancel",
      placeholder: "Optional reason for the rejection emails…",
    });
    if (reason === null) return;
    await runBulkAction("reject", "rejected", reason);
  }

  async function onBulkSuspend() {
    const confirmed = await askConfirmation({
      title: "Suspend selected",
      message: `Suspend eligible approved vendors among the ${selectedVendors.length} selected?`,
      confirmLabel: "Suspend",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;
    await runBulkAction("suspend", "suspended");
  }

  async function onBulkRestore() {
    const confirmed = await askConfirmation({
      title: "Restore selected",
      message: `Restore eligible suspended vendors among the ${selectedVendors.length} selected?`,
      confirmLabel: "Restore",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;
    await runBulkAction("restore", "restored");
  }

  async function onBulkReopen() {
    const confirmed = await askConfirmation({
      title: "Send selected to pending",
      message: `Move eligible rejected vendors among the ${selectedVendors.length} selected back to pending?`,
      confirmLabel: "Send to pending",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;
    await runBulkAction("reopen", "sent to pending");
  }

  async function onBulkResend() {
    const confirmed = await askConfirmation({
      title: "Resend verification",
      message: `Resend outstanding verification links for eligible vendors among the ${selectedVendors.length} selected?`,
      confirmLabel: "Resend links",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;
    await runBulkAction("resend_verification", "verification link(s) sent");
  }

  return (
    <div>
      {canWrite ? (
        <VendorsBulkActionsBar
          selectedVendors={selectedVendors}
          busy={busy}
          onClear={() => setSelected(new Set())}
          onApprove={() => void onBulkApprove()}
          onReject={() => void onBulkReject()}
          onSuspend={() => void onBulkSuspend()}
          onRestore={() => void onBulkRestore()}
          onReopen={() => void onBulkReopen()}
          onResendVerification={() => void onBulkResend()}
        />
      ) : null}

      <div className="overflow-x-auto rounded-xl ring-1 ring-border">
        <table className="w-full min-w-[760px] border-collapse text-left text-[14px]">
          <thead className="bg-[#F9FAFB] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8b8499]">
            <tr>
              {canWrite ? (
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    className="checkbox-primary scale-90"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Select all vendors"
                  />
                </th>
              ) : null}
              <th className="px-2 py-2.5">S/N</th>
              <th className="px-2 py-2.5">Contact</th>
              <th className="px-2 py-2.5">Brand</th>
              <th className="px-2 py-2.5">Description</th>
              <th className="px-2 py-2.5">State</th>
              <th className="px-2 py-2.5">Clicks</th>
              <th className="px-2 py-2.5">Category</th>
              <th className="px-2 py-2.5">Status</th>
              <th className="w-12 px-2 py-2.5">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={canWrite ? 10 : 9} className="px-3 py-6">
                  <EmptyState
                    variant="search"
                    title="No vendors match these filters"
                    description="Try clearing filters or search — new listings will appear here as they’re submitted."
                    className="border-0 bg-transparent py-8"
                  />
                </td>
              </tr>
            ) : (
              rows.map(({ vendor, serialNumber }) => {
                const status = vendorProcessPresentation(vendor);
                const menuOpen = openMenuId === vendor.id;
                return (
                  <tr
                    key={vendor.id}
                    className="border-t border-border/70 bg-white transition hover:bg-[#fcfbf7]"
                  >
                    {canWrite ? (
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          className="checkbox-primary scale-90"
                          checked={selected.has(vendor.id)}
                          onChange={() => toggleOne(vendor.id)}
                          aria-label={`Select ${vendor.businessName}`}
                        />
                      </td>
                    ) : null}
                    <td className="px-2 py-2 tabular-nums text-foreground/65">
                      {serialNumber}
                    </td>
                    <td className="px-2 py-2 font-medium text-foreground">
                      {vendorContactName(vendor)}
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex min-w-[140px] items-center gap-2">
                        <VendorLogoAvatar
                          logoPath={vendor.logoPath}
                          businessName={vendor.businessName}
                          size="sm"
                        />
                        <span className="truncate font-medium text-foreground/90">
                          {vendor.businessName}
                        </span>
                      </div>
                    </td>
                    <td className="max-w-[180px] px-2 py-2 text-muted">
                      <span className="line-clamp-1">
                        {truncate(vendor.description, 42)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-foreground/75">
                      {vendor.state}
                    </td>
                    <td className="px-2 py-2 tabular-nums text-foreground/75">
                      {vendor.whatsappClickCount.toLocaleString("en-NG")}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-foreground/75">
                      {vendor.category.name}
                    </td>
                    <td className="px-2 py-2">
                      <span
                        className={`inline-flex max-w-[9.5rem] truncate rounded-full px-2 py-0.5 text-[10px] font-medium ${status.className}`}
                        title={status.label}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="relative px-2 py-2">
                      <VendorsRowActionsMenu
                        vendor={vendor}
                        canWrite={canWrite}
                        open={menuOpen}
                        menuRef={
                          menuOpen
                            ? (node) => {
                                menuRef.current = node;
                              }
                            : undefined
                        }
                        onToggle={() =>
                          setOpenMenuId((id) =>
                            id === vendor.id ? null : vendor.id,
                          )
                        }
                        onClose={() => setOpenMenuId(null)}
                        onApprove={() => void onApproveOne(vendor)}
                        onReject={() => void onRejectOne(vendor)}
                        onSuspend={() => void onSuspendOne(vendor)}
                        onRestore={() => void onRestoreOne(vendor)}
                        onReopen={() => void onReopenOne(vendor)}
                        onResendVerification={() => void onResendOne(vendor)}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <VendorsPagination page={page} pageSize={pageSize} total={total} />
    </div>
  );
}
