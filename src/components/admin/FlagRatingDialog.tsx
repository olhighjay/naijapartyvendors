/**
 * Modal to pick a flag reason (custom radios) before submitting.
 */
"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RATING_FLAG_REASONS } from "@/utils/rating-flag-label";
import type { RatingFlagReason } from "@/generated/prisma/client";

type FlagRatingDialogProps = {
  open: boolean;
  pending?: boolean;
  reviewerName?: string;
  initialReason?: RatingFlagReason | null;
  onClose: () => void;
  onSubmit: (flagReason: RatingFlagReason) => void;
};

export function FlagRatingDialog({
  open,
  pending = false,
  reviewerName,
  initialReason = null,
  onClose,
  onSubmit,
}: FlagRatingDialogProps) {
  const titleId = useId();
  const descId = useId();
  const [selected, setSelected] = useState<RatingFlagReason | null>(
    initialReason,
  );

  useEffect(() => {
    if (!open) return;
    setSelected(initialReason);
  }, [open, initialReason]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, pending, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Dismiss dialog"
        disabled={pending}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-xl ring-1 ring-border"
      >
        <h2 id={titleId} className="text-lg font-semibold text-foreground">
          Flag review
        </h2>
        <p id={descId} className="mt-1 text-sm text-muted">
          {reviewerName
            ? `Choose why you’re flagging ${reviewerName}’s review. It will stay visible with a warning tag.`
            : "Choose why you’re flagging this review. It will stay visible with a warning tag."}
        </p>

        <fieldset className="mt-5 space-y-2" disabled={pending}>
          <legend className="sr-only">Flag reason</legend>
          {RATING_FLAG_REASONS.map((reason) => {
            const isSelected = selected === reason.value;
            return (
              <label
                key={reason.value}
                className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-3 ring-1 transition ${
                  isSelected
                    ? "bg-primary/5 ring-primary"
                    : "bg-surface ring-border hover:bg-[#faf8f2]"
                }`}
              >
                <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                  <input
                    type="radio"
                    name="flagReason"
                    value={reason.value}
                    checked={isSelected}
                    onChange={() => setSelected(reason.value)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition ${
                      isSelected
                        ? "border-primary bg-primary"
                        : "border-[#c9c3b8] bg-white"
                    }`}
                  >
                    {isSelected ? (
                      <span className="h-2 w-2 rounded-full bg-white" />
                    ) : null}
                  </span>
                </span>
                <span className="text-sm font-medium text-foreground">
                  {reason.label}
                </span>
              </label>
            );
          })}
        </fieldset>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={pending || !selected}
            onClick={() => {
              if (!selected) return;
              onSubmit(selected);
            }}
          >
            Flag
          </Button>
        </div>
      </div>
    </div>
  );
}
