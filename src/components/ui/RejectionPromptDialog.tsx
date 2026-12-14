/**
 * Modal that collects an optional rejection reason.
 * Driven by `useRejectionPromptStore` — Confirm returns the textarea value
 * (may be empty); Cancel / backdrop returns null.
 */
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useRejectionPromptStore } from "@/stores/rejection-prompt-store";

export function RejectionPromptDialog() {
  const open = useRejectionPromptStore((state) => state.open);
  const request = useRejectionPromptStore((state) => state.request);
  const closeRejectionPrompt = useRejectionPromptStore(
    (state) => state.closeRejectionPrompt,
  );
  const [reason, setReason] = useState("");

  // Reset the textarea whenever a new prompt opens
  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  if (!open || !request) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Dismiss dialog"
        onClick={() => closeRejectionPrompt(null)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rejection-prompt-title"
        aria-describedby="rejection-prompt-message"
        className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-xl ring-1 ring-border"
      >
        <h2 id="rejection-prompt-title" className="text-lg font-semibold text-foreground">
          {request.title}
        </h2>
        <p id="rejection-prompt-message" className="mt-2 text-sm text-muted">
          {request.message}
        </p>
        <label htmlFor="rejection-reason" className="mt-4 block text-sm font-medium text-foreground">
          Reason <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="rejection-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={4}
          maxLength={500}
          placeholder={request.placeholder ?? "Share why this listing is being rejected…"}
          className="mt-1.5 w-full resize-y rounded-xl border border-border bg-white px-3 py-2 text-sm text-foreground outline-none ring-primary/30 placeholder:text-muted focus:ring-2"
        />
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => closeRejectionPrompt(null)}>
            {request.cancelLabel ?? "Cancel"}
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => closeRejectionPrompt(reason.trim())}
          >
            {request.confirmLabel ?? "Reject"}
          </Button>
        </div>
      </div>
    </div>
  );
}
