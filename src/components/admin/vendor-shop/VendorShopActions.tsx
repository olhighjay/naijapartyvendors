/**
 * Status / moderation actions for the shop view.
 *
 * Visibility rules:
 * - Edit + Suspend → APPROVED only
 * - Approve + Reject → both email and WhatsApp verified (pending review / re-approve)
 * - Restore → SUSPENDED
 * - Resend verify → outstanding email or WhatsApp step
 *
 * Buttons share one flex row and wrap only when the viewport is too narrow.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import {
  adminReopenFormAction,
  adminResendVerificationFormAction,
  adminRestoreFormAction,
  adminSuspendFormAction,
} from "@/app/actions/form-wrappers";
import {
  approveVendorAction,
  rejectVendorAction,
} from "@/app/actions/vendors-admin";
import { useConfirmDialogStore } from "@/stores/confirm-dialog-store";
import { useRejectionPromptStore } from "@/stores/rejection-prompt-store";
import { useToastStore } from "@/stores/toast-store";
import { getVendorModerationCapabilities } from "@/utils/vendor-moderation-capabilities";

const actionButtonBase =
  "inline-flex h-12 shrink-0 items-center justify-center rounded-full px-6 text-sm font-semibold transition whitespace-nowrap";

export function VendorShopActions({
  vendorId,
  businessName,
  status,
  emailVerifiedAt,
  whatsappVerifiedAt,
}: {
  vendorId: string;
  businessName: string;
  status: string;
  emailVerifiedAt: string | null;
  whatsappVerifiedAt: string | null;
}) {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const askConfirmation = useConfirmDialogStore((state) => state.askConfirmation);
  const askRejectionReason = useRejectionPromptStore(
    (state) => state.askRejectionReason,
  );
  const capabilities = getVendorModerationCapabilities({
    status,
    emailVerifiedAt,
    whatsappVerifiedAt,
  });
  const canResend =
    capabilities.canResendEmail || capabilities.canResendWhatsapp;

  async function runAction(
    action: () => Promise<void>,
    successMessage: string,
  ) {
    try {
      await action();
      showToast(successMessage, "success");
      router.refresh();
    } catch (error) {
      // Successful form wrappers call redirect() which throws a special error
      if (isRedirectError(error)) throw error;
      showToast(
        error instanceof Error ? error.message : "Something went wrong.",
        "error",
      );
    }
  }

  async function onApprove() {
    const confirmed = await askConfirmation({
      title: "Approve business",
      message: `Are you sure you want to approve “${businessName}”? It will appear in the public directory and the vendor will be emailed.`,
      confirmLabel: "Approve",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;

    const result = await approveVendorAction(vendorId);
    if (!result.ok) {
      showToast(result.error ?? "Approve failed.", "error");
      return;
    }
    showToast(`“${businessName}” was approved.`, "success");
    router.refresh();
  }

  async function onReject() {
    const reason = await askRejectionReason({
      title: "Reject business",
      message: `Are you sure you want to reject “${businessName}”?`,
      confirmLabel: "Reject",
      cancelLabel: "Cancel",
      placeholder: "Optional reason for the rejection email…",
    });
    if (reason === null) return;

    const result = await rejectVendorAction(vendorId, reason);
    if (!result.ok) {
      showToast(result.error ?? "Reject failed.", "error");
      return;
    }
    showToast(`“${businessName}” was rejected.`, "success");
    router.refresh();
  }

  async function onSuspend() {
    const confirmed = await askConfirmation({
      title: "Suspend account",
      message: `Suspend “${businessName}”? It will disappear from the public directory until restored.`,
      confirmLabel: "Suspend Account",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;
    const formData = new FormData();
    formData.set("id", vendorId);
    await runAction(
      () => adminSuspendFormAction(formData),
      `“${businessName}” was suspended.`,
    );
  }

  async function onRestore() {
    const confirmed = await askConfirmation({
      title: "Restore account",
      message: `Restore “${businessName}” to the public directory?`,
      confirmLabel: "Restore",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;
    const formData = new FormData();
    formData.set("id", vendorId);
    await runAction(
      () => adminRestoreFormAction(formData),
      `“${businessName}” was restored.`,
    );
  }

  return (
    <div className="space-y-3">
      {/* One row when space allows; wraps cleanly on narrow screens */}
      <div className="flex flex-wrap items-center gap-3">
        {capabilities.canEdit ? (
          <Link
            href={`/admin/vendors/${vendorId}/edit`}
            className={`${actionButtonBase} border border-border bg-white text-foreground hover:bg-[#faf8f2]`}
          >
            Edit listing
          </Link>
        ) : null}

        {canResend ? (
          <form action={adminResendVerificationFormAction}>
            <input type="hidden" name="id" value={vendorId} />
            <button
              type="submit"
              className={`${actionButtonBase} border border-border bg-white text-foreground hover:bg-[#faf8f2]`}
            >
              {capabilities.canResendEmail
                ? "Resend email link"
                : "Resend WhatsApp link"}
            </button>
          </form>
        ) : null}

        {capabilities.canApprove ? (
          <button
            type="button"
            onClick={() => void onApprove()}
            className={`${actionButtonBase} bg-primary text-primary-foreground hover:bg-primary/90`}
          >
            Approve
          </button>
        ) : null}

        {capabilities.canReject ? (
          <button
            type="button"
            onClick={() => void onReject()}
            className={`${actionButtonBase} bg-[#E85A4F] text-white hover:bg-[#d44d43]`}
          >
            Reject
          </button>
        ) : null}

        {capabilities.canReopen ? (
          <form action={adminReopenFormAction}>
            <input type="hidden" name="id" value={vendorId} />
            <button
              type="submit"
              className={`${actionButtonBase} border border-border bg-white text-foreground hover:bg-[#faf8f2]`}
            >
              Send back to pending
            </button>
          </form>
        ) : null}

        {capabilities.canSuspend ? (
          <button
            type="button"
            onClick={() => void onSuspend()}
            className={`${actionButtonBase} bg-[#E85A4F] text-white hover:bg-[#d44d43]`}
          >
            Suspend Account
          </button>
        ) : null}

        {capabilities.canRestore ? (
          <button
            type="button"
            onClick={() => void onRestore()}
            className={`${actionButtonBase} bg-primary text-primary-foreground hover:bg-primary/90`}
          >
            Restore Account
          </button>
        ) : null}
      </div>
    </div>
  );
}
