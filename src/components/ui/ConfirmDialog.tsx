/**
 * Modal confirmation dialog driven by `useConfirmDialogStore`.
 *
 * When `askConfirmation(...)` is called elsewhere, this component opens,
 * and Confirm / Cancel / backdrop click call `closeConfirmDialog(boolean)`
 * which resolves the Promise the caller is awaiting.
 */
"use client";

import { useConfirmDialogStore } from "@/stores/confirm-dialog-store";
import { Button } from "@/components/ui/Button";

export function ConfirmDialog() {
  const open = useConfirmDialogStore((state) => state.open);
  const request = useConfirmDialogStore((state) => state.request);
  const closeConfirmDialog = useConfirmDialogStore((state) => state.closeConfirmDialog);

  // Hidden until something calls askConfirmation
  if (!open || !request) return null;

  const isDanger = request.tone === "danger";

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      {/* Dimmed backdrop — clicking it cancels */}
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Dismiss dialog"
        onClick={() => closeConfirmDialog(false)}
      />
      {/* Dialog panel */}
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-xl ring-1 ring-border"
      >
        <h2 id="confirm-dialog-title" className="text-lg font-semibold text-foreground">
          {request.title}
        </h2>
        <p id="confirm-dialog-message" className="mt-2 text-sm text-muted whitespace-pre-line">
          {request.message}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => closeConfirmDialog(false)}>
            {request.cancelLabel ?? "Cancel"}
          </Button>
          <Button
            type="button"
            variant={isDanger ? "danger" : "primary"}
            onClick={() => closeConfirmDialog(true)}
          >
            {request.confirmLabel ?? "Confirm"}
          </Button>
        </div>
      </div>
    </div>
  );
}
