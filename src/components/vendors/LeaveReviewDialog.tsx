/**
 * Modal hosting the Google-verified rating form.
 */
"use client";

import { useEffect, useId } from "react";
import { RatingForm } from "@/components/vendors/RatingForm";

type LeaveReviewDialogProps = {
  open: boolean;
  vendorId: string;
  businessName: string;
  onClose: () => void;
};

export function LeaveReviewDialog({
  open,
  vendorId,
  businessName,
  onClose,
}: LeaveReviewDialogProps) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Dismiss dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-border sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id={titleId}
              className="font-display text-2xl font-semibold text-foreground"
            >
              Leave a review
            </h2>
            <p id={descId} className="mt-1 text-sm text-muted">
              Share your experience with {businessName}. You’ll sign in with
              Google when you submit.
            </p>
          </div>
          <button
            type="button"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-[#f5f2ea] hover:text-foreground"
            aria-label="Close"
            onClick={onClose}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
              <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="mt-5">
          <RatingForm vendorId={vendorId} embedded />
        </div>
      </div>
    </div>
  );
}
