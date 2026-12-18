/**
 * Admin ratings moderation: overflow menu + flag-reason modal.
 */
"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  banReviewerAction,
  flagRatingAction,
  restoreRatingAction,
  softDeleteRatingAction,
  unbanReviewerAction,
  unflagRatingAction,
} from "@/app/actions/ratings";
import { FlagRatingDialog } from "@/components/admin/FlagRatingDialog";
import { RatingsRowActionsMenu } from "@/components/admin/RatingsRowActionsMenu";
import { VendorsPagination } from "@/components/admin/VendorsPagination";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { StarRating } from "@/components/ui/StarRating";
import { useConfirmDialogStore } from "@/stores/confirm-dialog-store";
import { useToastStore } from "@/stores/toast-store";
import { formatDisplayDate } from "@/utils/format";
import { ratingFlagPublicTag } from "@/utils/rating-flag-label";
import type {
  RatingFlagReason,
  RatingStatus,
  ReviewerStatus,
} from "@/generated/prisma/client";

export type AdminRatingListItem = {
  id: string;
  score: number;
  comment: string | null;
  status: RatingStatus;
  flagReason: RatingFlagReason | null;
  createdAt: Date | string;
  vendor: { id: string; businessName: string; slug: string };
  reviewer: {
    id: string;
    name: string;
    email: string;
    status: ReviewerStatus;
  };
};

export function AdminRatingsList({
  ratings,
  page,
  pageSize,
  total,
  readOnly = false,
}: {
  ratings: AdminRatingListItem[];
  page: number;
  pageSize: number;
  total: number;
  /** Support role: view only, no moderation menu. */
  readOnly?: boolean;
}) {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const askConfirmation = useConfirmDialogStore((state) => state.askConfirmation);
  const [pending, startTransition] = useTransition();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [flagTarget, setFlagTarget] = useState<AdminRatingListItem | null>(null);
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

  function run(label: string, action: () => Promise<{ ok: boolean; error?: string }>) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        showToast(result.error ?? `Could not ${label}.`, "error");
        return;
      }
      showToast(`Review ${label}.`, "success");
      router.refresh();
    });
  }

  function onFlagSubmit(flagReason: RatingFlagReason) {
    if (!flagTarget) return;
    const ratingId = flagTarget.id;
    setFlagTarget(null);
    run("flagged", () => flagRatingAction({ id: ratingId, flagReason }));
  }

  async function onSoftDelete(ratingId: string) {
    const confirmed = await askConfirmation({
      title: "Delete review",
      message:
        "Soft-delete this review? It will disappear from the public site and stop counting toward the average.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;
    run("deleted", () => softDeleteRatingAction(ratingId));
  }

  async function onBan(reviewerId: string, name: string) {
    const confirmed = await askConfirmation({
      title: "Ban reviewer",
      message: `Ban “${name}”? They will not be able to leave new reviews.`,
      confirmLabel: "Ban",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;
    run("reviewer banned", () => banReviewerAction(reviewerId));
  }

  return (
    <>
      {ratings.length === 0 ? (
        <EmptyState
          variant="ratings"
          title="No ratings yet"
          description="When customers leave Google-verified reviews on vendor profiles, they’ll show up here for moderation."
        />
      ) : (
        <div className="space-y-3">
          {ratings.map((rating) => (
            <article
              key={rating.id}
              className="rounded-2xl bg-surface p-4 ring-1 ring-border"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{rating.reviewer.name}</p>
                    {rating.status === "FLAGGED" ? (
                      <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                        {ratingFlagPublicTag(rating.flagReason)}
                      </span>
                    ) : (
                      <Badge status={rating.status} />
                    )}
                    {rating.reviewer.status === "BANNED" ? (
                      <Badge status="DISABLED" label="Reviewer banned" />
                    ) : null}
                    <StarRating value={rating.score} size="sm" />
                  </div>
                  <p className="mt-1 break-words text-sm text-muted">
                    {rating.reviewer.email} · on {rating.vendor.businessName} ·{" "}
                    {formatDisplayDate(rating.createdAt)}
                  </p>
                  {rating.comment ? (
                    <p className="mt-2 text-sm">{rating.comment}</p>
                  ) : null}
                </div>

                {!readOnly ? (
                  <RatingsRowActionsMenu
                    reviewerName={rating.reviewer.name}
                    status={rating.status}
                    reviewerStatus={rating.reviewer.status}
                    open={openMenuId === rating.id}
                    menuRef={openMenuId === rating.id ? menuRef : undefined}
                    disabled={pending}
                    onToggle={() =>
                      setOpenMenuId((current) =>
                        current === rating.id ? null : rating.id,
                      )
                    }
                    onClose={() => setOpenMenuId(null)}
                    onFlag={() => setFlagTarget(rating)}
                    onUnflag={() =>
                      run("unflagged", () => unflagRatingAction(rating.id))
                    }
                    onDelete={() => void onSoftDelete(rating.id)}
                    onRestore={() =>
                      run("restored", () => restoreRatingAction(rating.id))
                    }
                    onBanReviewer={() =>
                      void onBan(rating.reviewer.id, rating.reviewer.name)
                    }
                    onUnbanReviewer={() =>
                      run("reviewer unbanned", () =>
                        unbanReviewerAction(rating.reviewer.id),
                      )
                    }
                  />
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <VendorsPagination page={page} pageSize={pageSize} total={total} />

      {!readOnly ? (
        <FlagRatingDialog
          open={Boolean(flagTarget)}
          pending={pending}
          reviewerName={flagTarget?.reviewer.name}
          initialReason={flagTarget?.flagReason ?? null}
          onClose={() => setFlagTarget(null)}
          onSubmit={onFlagSubmit}
        />
      ) : null}
    </>
  );
}
